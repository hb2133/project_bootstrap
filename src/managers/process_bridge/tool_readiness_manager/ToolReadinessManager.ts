import { ToolProfile } from '@/core/config/RuntimeProfile';
import { DelayAppQuitWhileBusy, IsPackagedApp } from '@/core/infra/DesktopApp';
import { OpenExternalUrl } from '@/core/infra/DesktopShell';
import { RunCancelledError } from '@/core/infra/ProcessErrors';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import { ToolInstallEventName } from '@/define/ProcessBridgeEventTypes';
import type { ToolMessage } from '@/define/MessageTypes';
import { ToolIds } from '@/define/ToolTypes';
import type { ToolId } from '@/define/ToolTypes';
import { ManagerType } from '@/managers/ManagerTypes';
import { ProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeManager';
import type {
    ToolCheckRequest,
    ToolEvent,
    ToolInstallResult,
    ToolResetResult,
    ToolStatus,
    ToolStatusRow,
} from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import type { ToolCheckResult, ToolInspectionItem } from '@/managers/tool_install_manager/ToolInstallManagerTypes';
import { ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import { SimulatedTool } from '@/managers/tool_install_manager/tools/SimulatedTool';
import type { SimulationMode } from '@/managers/tool_install_manager/tools/SimulatedTool';

function IsToolId(Value: unknown): Value is ToolId
{
    return typeof Value === 'string' && (ToolIds as string[]).includes(Value);
}

// 설치나 지우기가 멈춘 까닭. 도구가 멈춘 것이면 그 까닭을, 아니면 오류의 말을 담는다.
function DescribeProblem(Problem: unknown): ToolMessage
{
    if (Problem instanceof ToolInstallError)
    {
        return Problem.Reason;
    }

    if (Problem instanceof Error)
    {
        return { Key: 'Unexpected', Detail: Problem.message };
    }

    return { Key: 'Unexpected', Detail: String(Problem) };
}

function IsToolCheckRequest(Value: unknown): Value is ToolCheckRequest
{
    if (typeof Value !== 'object' || Value === null)
    {
        return false;
    }

    const Candidate = Value as Record<string, unknown>;

    return typeof Candidate.ProjectType === 'string'
        && typeof Candidate.InitFramework === 'boolean'
        && typeof Candidate.Git === 'boolean'
        && Array.isArray(Candidate.Addons)
        && Candidate.Addons.every((Addon) => typeof Addon === 'string');
}

// 화면의 도구 안내와 도구 상태 창이 process bridge로 부르는 자리 (Check, Recheck, Install, OpenDownload, Inspect, Reset).
// 도구를 찾고, 판단하고, 설치하는 일은 ToolInstallManager가 한다. 여기서는 화면에서 온 값을 확인하고, 결과를 화면이 쓰는 모양으로 바꾸고,
// 설치의 진행 상황을 이벤트로 보낸다. 까닭과 진행은 값(ToolMessage) 그대로 넘긴다. 글로 바꾸는 것은 화면의 Controller가 한다.
export class ToolReadinessManager extends ProcessBridgeManager
{
    public readonly Type = ManagerType.Conductor;
    public readonly Exposed = ['Prepare', 'Check', 'Recheck', 'Install', 'OpenDownload', 'Inspect', 'Reset'] as const;

    private readonly Tools = ToolInstallManager.GetInstance();
    // 설치하고 있으면 그 실행기. 설치는 한 번에 하나만 돈다.
    private ActiveRunner: ProcessRunner | null = null;
    private IsQuitHooked = false;
    // 도구를 지우고 있는지. 지우는 동안에는 설치하지 않고, 설치하는 동안에는 지우지 않는다.
    private IsResetting = false;
    // 개발 실행의 흉내를 걸었는지. 처음 부를 때 한 번만 건다.
    private IsSimulationApplied = false;

    // 도구를 미리 찾아 둔다. 화면이 열릴 때 한 번 부른다.
    public async Prepare(): Promise<void>
    {
        this.HookQuit();
        await this.ApplySimulation();
        await this.Tools.Initialize();
    }

    // 지금 설정에 필요한데 준비되지 않은 도구를 돌려준다. 찾아 둔 것으로 판단만 하므로 바로 끝난다.
    // 타입이나 설정을 고를 때마다 부른다. 미리 찾아 두는 일이 아직 끝나지 않았으면 그것을 기다린다.
    public async Check(Request: ToolCheckRequest): Promise<ToolStatus[]>
    {
        // bridge를 건너온 값은 그대로 믿지 않는다.
        if (IsToolCheckRequest(Request) === false)
        {
            return [];
        }

        await this.ApplySimulation();
        await this.Tools.Initialize();

        return this.ListMissing(Request);
    }

    // 도구를 다시 찾은 뒤에 판단한다. 사용자가 다시 확인을 눌렀을 때 부른다.
    // 앱을 켜 둔 채로 직접 설치했을 수 있기 때문이다.
    public async Recheck(Request: ToolCheckRequest): Promise<ToolStatus[]>
    {
        if (IsToolCheckRequest(Request) === false)
        {
            return [];
        }

        await this.ApplySimulation();
        await this.Tools.RefreshTools();

        return this.ListMissing(Request);
    }

    // 준비되지 않은 도구를 차례로 설치한다. 진행 상황은 이벤트로 보내고, 끝나면 결과를 돌려준다.
    public async Install(Request: ToolCheckRequest): Promise<ToolInstallResult>
    {
        if (IsToolCheckRequest(Request) === false)
        {
            return { Succeeded: false, Problems: [{ Key: 'BadRequest' }] };
        }

        if (this.ActiveRunner != null)
        {
            return { Succeeded: false, Problems: [{ Key: 'AlreadyInstalling' }] };
        }

        if (this.IsResetting)
        {
            return { Succeeded: false, Problems: [{ Key: 'BusyResetting' }] };
        }

        this.HookQuit();


        const Runner = new ProcessRunner();
        const EmitEvent = (Event: ToolEvent) => this.Emit(ToolInstallEventName, Event);

        // 설치를 또 누르지 못하게 먼저 잡아 둔다.
        this.ActiveRunner = Runner;

        try
        {
            await this.ApplySimulation();
            await this.Tools.Initialize();

            const Outcomes = await this.Tools.InstallTools(
                Request,
                Runner,
                {
                    OnToolStarted: (Tool, _Judgement, Index, Total) => EmitEvent({ Kind: 'tool-started', ToolName: Tool.ShortName, Index, Total }),
                    OnMessage: (Message: ToolMessage) => EmitEvent({ Kind: 'tool-message', Message }),
                    OnProgress: (Ratio: number | null) => EmitEvent({ Kind: 'tool-progress', Ratio }),
                },
            );

            // 준비되지 않은 채로 남은 도구의 안내를 모은다.
            const Guides: ToolMessage[] = [];

            for (const Outcome of Outcomes)
            {
                if (Outcome.Guide != null)
                {
                    Guides.push(Outcome.Guide);
                }
            }

            return { Succeeded: Guides.length === 0, Problems: Guides };
        }
        catch (Problem)
        {
            if (Problem instanceof RunCancelledError)
            {
                return { Succeeded: false, Problems: [{ Key: 'InstallCancelled' }] };
            }

            return { Succeeded: false, Problems: [DescribeProblem(Problem)] };
        }
        finally
        {
            this.ActiveRunner = null;
        }
    }

    // 도구의 공식 설치 안내를 기본 브라우저로 연다. 화면이 준 주소를 열지 않는다. 도구 Id로 정해진 주소만 연다.
    public async OpenDownload(ToolId: ToolId): Promise<void>
    {
        if (IsToolId(ToolId) === false)
        {
            return;
        }

        const Tool = this.Tools.FindTool(ToolId);

        if (Tool != null)
        {
            await OpenExternalUrl(Tool.GuideUrl);
        }
    }

    // 도구 상태 창이 열릴 때와 다시 확인할 때 부른다. 이 PC에서 도구를 다시 찾은 뒤에, 도구마다 지금 모습을 돌려준다.
    public async Inspect(): Promise<ToolStatusRow[]>
    {
        await this.ApplySimulation();
        await this.Tools.RefreshTools();

        return this.Tools.InspectTools().map((Item) => this.ToRow(Item));
    }

    // 이 앱이 설치해 둔 도구 하나를 지운다. 무엇을 지울지는 화면이 확인 창으로 사용자에게 먼저 보여 준다.
    // 설치하는 중이면 지우지 않는다.
    public async Reset(ToolId: ToolId): Promise<ToolResetResult>
    {
        if (IsToolId(ToolId) === false)
        {
            return { Succeeded: false, Problem: { Key: 'BadRequest' } };
        }

        if (this.ActiveRunner != null)
        {
            return { Succeeded: false, Problem: { Key: 'BusyInstalling' } };
        }

        if (this.IsResetting)
        {
            return { Succeeded: false, Problem: { Key: 'AlreadyResetting' } };
        }

        this.HookQuit();
        this.IsResetting = true;

        try
        {
            await this.ApplySimulation();
            await this.Tools.ResetTool(ToolId, () => undefined);

            return { Succeeded: true, Problem: null };
        }
        catch (Problem)
        {
            return { Succeeded: false, Problem: DescribeProblem(Problem) };
        }
        finally
        {
            this.IsResetting = false;
        }
    }

    // 설치나 지우기 중에 앱을 끄면: 설치는 취소하고, 설치나 지우기가 정리까지 끝난 뒤에 끈다. 화면이 열릴 때(그리고 설치하거나 지울 때) 한 번만 건다.
    // 명령 통로로 넘어온 명령(에이전트)이 시킨 설치와 지우기도 기다린다 (ToolInstallManager.IsWorking). 그것은 취소하지 않고 끝까지 한다.
    // 지우기는 몇 초짜리라 취소하지 않고 끝까지 한다. 반쯤 지운 채로 두지 않으려는 것이다.
    // 설치를 취소하면 띄운 명령(압축 풀기 등)도 끝나고, 임시 폴더를 치운 뒤에 돌아온다.
    private HookQuit(): void
    {
        if (this.IsQuitHooked)
        {
            return;
        }

        this.IsQuitHooked = true;
        DelayAppQuitWhileBusy(() => this.ActiveRunner != null || this.IsResetting || this.Tools.IsWorking, () => this.CancelAll());
    }

    private CancelAll(): void
    {
        if (this.ActiveRunner != null)
        {
            this.ActiveRunner.Cancel();
        }
    }

    // 지금 설정에 필요한 도구 가운데 준비되지 않은 것을, 화면이 쓰는 모양으로.
    private ListMissing(Request: ToolCheckRequest): ToolStatus[]
    {
        const Missing: ToolStatus[] = [];

        for (const Result of this.Tools.JudgeTools(Request))
        {
            if (Result.Judgement.Issue != null)
            {
                Missing.push(this.ToStatus(Result, Result.Judgement.Issue));
            }
        }

        return Missing;
    }

    private ToStatus(Result: ToolCheckResult, Issue: ToolMessage): ToolStatus
    {
        return {
            Id: Result.Tool.Id,
            Name: Result.Tool.ShortName,
            Issue,
            IsOutdated: Result.Judgement.IsOutdated,
            CanInstall: Result.InstallBlockReason == null,
            InstallBlockReason: Result.InstallBlockReason,
        };
    }

    // 도구 하나의 모습을 상태 창이 쓰는 모양으로.
    private ToRow(Item: ToolInspectionItem): ToolStatusRow
    {
        return {
            Id: Item.Tool.Id,
            Name: Item.Tool.ShortName,
            Presence: Item.Inspection.Presence,
            Version: Item.Inspection.Version,
            Location: Item.Inspection.Location,
            IsInstalledHere: Item.Inspection.IsInstalledHere,
            CanReset: Item.Inspection.CanUninstall,
            InstallFolder: Item.Inspection.InstallFolder,
            PathFolder: Item.Inspection.PathFolder,
        };
    }

    // 개발 실행에서만, 환경 변수로 "도구가 없는 상태"를 흉내 낸다. 형식은 RuntimeProfile.ts의 ToolProfile에 있다.
    // 진짜 도구의 자리에 흉내 도구(SimulatedTool)를 바꿔 끼운다. 그 뒤로는 화면, 명령, 만들기가 모두 그 도구를 본다.
    private async ApplySimulation(): Promise<void>
    {
        if (this.IsSimulationApplied)
        {
            return;
        }

        this.IsSimulationApplied = true;

        if (IsPackagedApp())
        {
            return;
        }

        const Raw = (process.env[ToolProfile.SimulationVariable] ?? '').trim();

        if (Raw === '')
        {
            return;
        }

        const [IdsPart, ModePart] = Raw.split(':');
        let Mode: SimulationMode = 'ok';

        if (ModePart === 'fail' || ModePart === 'manual')
        {
            Mode = ModePart;
        }

        for (const Id of IdsPart.split(',').map((Value) => Value.trim()).filter(IsToolId))
        {
            const Real = this.Tools.FindTool(Id);

            if (Real != null)
            {
                await this.Tools.ReplaceTool(new SimulatedTool(Real, Mode));
            }
        }
    }
}
