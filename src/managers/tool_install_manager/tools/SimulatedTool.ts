import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { RequiredTool, ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import type {
    ToolDirectory,
    ToolInspection,
    ToolInstallRun,
    ToolJudgeContext,
    ToolJudgement,
    ToolNeedOptions,
} from '@/managers/tool_install_manager/tools/RequiredTool';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';

// 흉내의 방식. ok는 설치하면 준비된다. fail은 설치가 실패한다. manual은 자동으로 설치할 수 없다고 답한다.
export type SimulationMode = 'ok' | 'fail' | 'manual';

const StepMs = 900;
const PercentStep = 2;
const PercentIntervalMs = 60;

function Wait(DurationMs: number): Promise<void>
{
    return new Promise<void>((Resolve) =>
    {
        setTimeout(Resolve, DurationMs);
    });
}

// 개발 실행에서만 쓰는 흉내. 진짜 도구의 자리에 들어가서, 없는 것처럼 답하고 설치하는 척을 한다.
// 이 PC를 들여다보지 않고, 아무것도 설치하지 않는다. 도구가 없는 PC의 화면을 이 PC에서 확인하려고 쓴다.
// 이름, 필요한 때처럼 도구에 대한 사실은 진짜 도구의 것을 그대로 쓴다.
export class SimulatedTool extends RequiredTool
{
    public readonly Id: ToolId;
    public readonly Name: string;
    public readonly ShortName: string;
    public readonly CheckCommands: string[][];
    public readonly MinimumVersion: SemanticVersion | null;
    public readonly InstallDirectory: ToolDirectory;
    public readonly PathDirectory: ToolDirectory;
    public readonly InstalledFile: string;
    public readonly OtherDirectories: ToolDirectory[];
    public readonly GuideUrl: string;
    public override readonly DependsOn: ToolId[];

    private readonly Real: RequiredTool;
    private readonly Mode: SimulationMode;
    // 설치하는 척을 끝냈는지.
    private IsInstalled = false;

    public constructor(Real: RequiredTool, Mode: SimulationMode)
    {
        super();
        this.Real = Real;
        this.Mode = Mode;
        this.Id = Real.Id;
        this.Name = Real.Name;
        this.ShortName = Real.ShortName;
        this.CheckCommands = Real.CheckCommands;
        this.MinimumVersion = Real.MinimumVersion;
        this.InstallDirectory = Real.InstallDirectory;
        this.PathDirectory = Real.PathDirectory;
        this.InstalledFile = Real.InstalledFile;
        this.OtherDirectories = Real.OtherDirectories;
        this.GuideUrl = Real.GuideUrl;
        this.DependsOn = Real.DependsOn;
    }

    public override IsNeeded(Options: ToolNeedOptions): boolean
    {
        return this.Real.IsNeeded(Options);
    }

    // 1. 찾기. 이 PC를 들여다보지 않는다.
    public override Find(): Promise<void>
    {
        this.Found = null;

        return Promise.resolve();
    }

    // 2. 판정. 설치하는 척을 끝내기 전에는 없는 것으로 답한다.
    public override Judge(): ToolJudgement
    {
        if (this.IsInstalled)
        {
            return { Issue: null, IsOutdated: false };
        }

        return { Issue: { Key: 'SimulatedMissing' }, IsOutdated: false };
    }

    // 3. 설치 가능 여부.
    public override GetInstallBlockReason(): ToolMessage | null
    {
        if (this.Mode === 'manual')
        {
            return { Key: 'SimulatedManual' };
        }

        return null;
    }

    // 4. 설치 실행. 진행률이 있는 구간과 없는 구간을 차례로 보여준다. 실제로는 아무것도 설치하지 않는다.
    public override async Install(Judgement: ToolJudgement, Context: ToolJudgeContext, Run: ToolInstallRun): Promise<void>
    {
        void Judgement;
        void Context;

        Run.OnMessage({ Key: 'SimulatedPreparing', Tool: this.Name });
        await Wait(StepMs);

        for (let Percent = 0; Percent <= 100; Percent += PercentStep)
        {
            Run.Runner.ThrowIfCancelled();
            Run.OnProgress(Percent / 100);
            Run.OnMessage({ Key: 'SimulatedDownload', Percent });
            await Wait(PercentIntervalMs);
        }

        Run.OnProgress(null);
        Run.OnMessage({ Key: 'SimulatedExtracting' });
        await Wait(StepMs);

        if (this.Mode === 'fail')
        {
            throw new ToolInstallError({ Key: 'SimulatedFailure' });
        }

        this.IsInstalled = true;
    }

    // 5. 다시 점검. 이 PC를 들여다보지 않으므로 판정만 다시 한다.
    public override Verify(): Promise<ToolJudgement>
    {
        return Promise.resolve(this.Judge());
    }

    // 6. 직접 설치 안내. 기본 동작 그대로.
    public override DescribeGuide(Judgement: ToolJudgement, InstallBlockReason: ToolMessage | null, InstallError: ToolMessage | null): ToolMessage
    {
        return super.DescribeGuide(Judgement, InstallBlockReason, InstallError);
    }

    // 7. 지우기. 설치하는 척을 한 것만 되돌린다. 이 PC의 폴더와 PATH는 건드리지 않는다.
    public override Uninstall(OnMessage: (Message: ToolMessage) => void): Promise<void>
    {
        OnMessage({ Key: 'SimulatedRemoved', Tool: this.Name });
        this.IsInstalled = false;

        return Promise.resolve();
    }

    // 맞추기. 이 PC의 폴더와 PATH를 건드리지 않는다.
    public override Reconcile(): Promise<void>
    {
        return Promise.resolve();
    }

    // 이 PC를 들여다보지 않는다. 설치하는 척을 끝냈으면 이 앱이 설치해 둔 것으로 보인다.
    public override Inspect(): ToolInspection
    {
        let Presence: ToolInspection['Presence'] = 'missing';

        if (this.IsInstalled)
        {
            Presence = 'ready';
        }

        return {
            Presence,
            Version: null,
            Location: null,
            IsInstalledHere: this.IsInstalled,
            CanUninstall: this.IsInstalled,
            InstallFolder: '(simulation)',
            PathFolder: '(simulation)',
        };
    }
}
