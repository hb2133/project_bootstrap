import { TryAcquireLock } from '@/core/infra/CrossProcessLock';
import type { HeldLock } from '@/core/infra/CrossProcessLock';
import { FetchNodeEngineRange } from '@/core/infra/NpmRegistry';
import { RunCancelledError } from '@/core/infra/ProcessErrors';
import type { CommandRunner } from '@/core/infra/ProcessRunner';
import { RefreshProcessPath } from '@/core/infra/WindowsUserPath';
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { NodeRequirementManager } from '@/managers/node_requirement_manager/NodeRequirementManager';
import type { NodeEngineRange } from '@/managers/node_requirement_manager/NodeRequirementManagerTypes';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import type {
    NodeRangeSource,
    ToolCheckResult,
    ToolInstallListener,
    ToolInspectionItem,
    ToolInstallOutcome,
    ToolTarget,
} from '@/managers/tool_install_manager/ToolInstallManagerTypes';
import { Flutter } from '@/managers/tool_install_manager/tools/Flutter';
import { Git } from '@/managers/tool_install_manager/tools/Git';
import { NodeJs } from '@/managers/tool_install_manager/tools/NodeJs';
import { ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import type { RequiredTool, ToolJudgeContext } from '@/managers/tool_install_manager/tools/RequiredTool';

// 레지스트리의 답을 기다리는 시간. 넘으면 그 패키지의 범위는 모르는 것으로 둔다.
const RegistryTimeoutMs = 3_000;
// 설치, 지우기, 맞추기의 잠금 이름 (core/infra/CrossProcessLock.ts). 화면과 명령이 같은 이름을 쓴다.
const ToolLockName = 'project-bootstrap-tools';

// 프로젝트를 만드는 데 필요한 도구(Node.js, Flutter, Git)를 찾고, 준비됐는지 판단하고, 없으면 설치한다.
// 도구 하나에 대한 것은 그 도구의 클래스(tools 폴더)가 안다. 여기서는 어떤 타입에 어떤 도구가 필요한지와, 단계를 부르는 순서만 안다.
// 자동 설치는 Windows에서만 한다. Git 사용자 정보처럼 설치가 아니라 설정인 항목은 다루지 않는다.
export class ToolInstallManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    // 도구의 원본. 도구마다 객체는 여기에 하나만 있다. 값은 모두 상위 클래스(RequiredTool)로 다룬다.
    private readonly Tools = new Map<ToolId, RequiredTool>();

    // 프로젝트 타입마다 그 타입에 필요한 도구를 담는 표. 타입 하나에 한 줄씩 둔다.
    // 새 객체를 만들지 않고 위의 원본을 가리킨다. 한 도구에 대해 알아낸 것을 모든 타입이 같이 쓴다.
    private readonly NodeTools = new Map<ToolId, RequiredTool>();
    private readonly WxtTools = new Map<ToolId, RequiredTool>();
    private readonly ElectronTools = new Map<ToolId, RequiredTool>();
    private readonly FlutterDesktopTools = new Map<ToolId, RequiredTool>();
    private readonly FlutterMobileTools = new Map<ToolId, RequiredTool>();

    // 패키지마다 요구하는 Node.js 범위. 초기화 때 물어 둔다.
    private readonly NodeEngineRanges = new Map<string, string>();
    // 위의 범위를 알아 오는 것. 보통은 npm 레지스트리에 묻는다.
    private FindNodeRange: NodeRangeSource = FetchNodeEngineRange;
    // 초기화가 돌고 있거나 끝났으면 그 일. 아직 시작하지 않았으면 null.
    private Initializing: Promise<void> | null = null;
    // 설치, 지우기, 맞추기의 잠금 이름. 테스트가 바꿔 끼운다.
    private LockName = ToolLockName;
    // 찾기 전에 맞추기를 하는지. 테스트가 끈다 (이 PC의 develop 폴더와 PATH를 건드리지 않게).
    private IsReconcileEnabled = true;
    // 이 프로세스에서 돌고 있는 맞추기. 없으면 null. 설치와 지우기는 이것이 끝나기를 기다린 뒤에 잠금을 잡는다.
    private Reconciling: Promise<void> | null = null;
    // 이 프로세스에서 잠금을 잡고 하는 일(설치, 지우기)의 수. 화면이 꺼질 때 기다릴지 본다.
    private ActiveWorkCount = 0;

    // 도구의 원본을 만들고, 타입마다 필요한 도구를 하나씩 적어 등록한다.
    // 도구를 늘릴 때는 그 도구의 클래스를 만들고 원본에 한 줄을 더한다.
    // 타입을 늘릴 때는 위에 표를 한 줄 더하고, 여기에 한 묶음을 더하고, 아래의 FindToolTable과 PutTool에도 그 표를 적는다.
    // 표에 적은 순서가 설치하는 순서다. 다른 도구를 쓰는 도구는 그 도구 뒤에 적는다.
    public constructor()
    {
        super();

        // 도구의 원본
        this.Register(new NodeJs());
        this.Register(new Flutter());
        this.Register(new Git());

        // 웹 앱 (nodejs-front)
        this.Require(this.NodeTools, 'node');
        this.Require(this.NodeTools, 'git');

        // 브라우저 확장 (wxt-browser-extension)
        this.Require(this.WxtTools, 'node');
        this.Require(this.WxtTools, 'git');

        // Electron 데스크톱 (electron-desktop)
        this.Require(this.ElectronTools, 'node');
        this.Require(this.ElectronTools, 'git');

        // Flutter 데스크톱 (flutter-desktop). Flutter SDK가 Git을 쓰므로 Git이 먼저다.
        this.Require(this.FlutterDesktopTools, 'git');
        this.Require(this.FlutterDesktopTools, 'flutter');

        // Flutter 모바일 (flutter-mobile). Flutter SDK가 Git을 쓰므로 Git이 먼저다.
        this.Require(this.FlutterMobileTools, 'git');
        this.Require(this.FlutterMobileTools, 'flutter');
    }

    // 이 프로세스에서 설치나 지우기를 하고 있는지. 화면에서 시킨 것과, 명령 통로로 넘어온 명령(에이전트)이 시킨 것을 모두 센다.
    public get IsWorking(): boolean
    {
        return this.ActiveWorkCount > 0;
    }

    // 밖에서 부르는 자리. 도구가 무엇이고 어떻게 찾고 설치하는지는 여기서 모른다. 그것은 도구의 클래스가 안다.
    // 여기서는 어느 단계를 언제 부르는지만 정한다.
    //   초기화 (Initialize)   앱을 켰을 때 한 번. 도구를 전부 찾아 두고, Node.js 요구 범위를 물어 둔다.
    //   판단 (JudgeTools)     타입이나 설정을 고를 때. 적어 둔 것으로 판정만 한다. 이 PC를 다시 들여다보지 않는다.
    //   설치 (InstallTools)   사용자가 설치를 시켰을 때. 도구마다 설치, 다시 점검, 안내를 끝내고 다음 도구로 간다.
    //   상태 (InspectTools)   도구 상태 창이나 명령(Tool.Status). 도구마다 찾아 둔 모습을 보여 준다.
    //   지우기 (ResetTool)    도구 상태 창이나 명령(Tool.Reset). 이 프로그램이 설치해 둔 도구 하나를 지우고 다시 찾는다.

    // 초기화. 한 번만 한다. 여러 곳에서 불러도 같은 일을 두 번 하지 않는다.
    public Initialize(): Promise<void>
    {
        if (this.Initializing == null)
        {
            // 초기화가 실패하면 그 일을 버린다. 그러지 않으면 다음에 불러도 실패한 일만 돌려받는다.
            this.Initializing = this.RunInitialize().catch((Problem: unknown) =>
            {
                this.Initializing = null;
                throw Problem;
            });
        }

        return this.Initializing;
    }

    // 도구를 전부 찾아서 도구마다 적어 둔다. 타입과 무관하다.
    // 찾기는 도구마다 명령을 실행해 보므로 한꺼번에 돌린다. 기다리는 동안 이 프로세스(화면의 메인 프로세스)를 멈추지 않는다.
    // 찾기 전에 이 프로그램이 쓰는 자리를 맞춘다. 설치나 지우기가 끊긴 뒤에도 원래대로 보이게 하려는 것이다.
    public async CheckTools(): Promise<void>
    {
        const Tools = Array.from(this.Tools.values());

        // 맞추기
        await this.ReconcileTools();

        // 1. 찾기
        await Promise.all(Tools.map((Tool) => Tool.Find()));

        // 못 찾은 도구가 있으면 등록된 PATH를 다시 읽고, 그 도구만 다시 찾는다.
        // 이 프로그램을 켠 뒤에 설치한 도구는 이 프로세스의 PATH에 아직 없기 때문이다.
        const Missing = Tools.filter((Tool) => Tool.IsFound === false);

        if (Missing.length > 0)
        {
            await RefreshProcessPath();

            // 1. 찾기
            await Promise.all(Missing.map((Tool) => Tool.Find()));
        }
    }

    // 적어 둔 것을 지금의 PC에 맞춘다. 초기화를 한 적이 없으면 초기화를 하고, 했으면 도구를 다시 찾는다.
    // 사용자가 다시 확인을 시켰을 때, 명령으로 확인을 시켰을 때, 프로젝트를 만들기 직전에 부른다.
    // 이 프로그램을 켜 둔 채로 사용자가 직접 설치했을 수 있기 때문이다.
    public async RefreshTools(): Promise<void>
    {
        if (this.Initializing == null)
        {
            await this.Initialize();
            return;
        }

        await this.Initializing;
        await this.CheckTools();
    }

    // 판단. 고른 타입과 설정에 필요한 도구마다 판정을 하고, 준비되지 않았으면 자동으로 설치할 수 있는지까지 본다.
    public JudgeTools(Target: ToolTarget): ToolCheckResult[]
    {
        const Context = this.BuildJudgeContext(Target);
        const Results: ToolCheckResult[] = [];

        for (const Tool of this.ListNeededTools(Target))
        {
            // 2. 판정
            const Judgement = Tool.Judge(Context);

            // 3. 설치 가능 여부. 준비되지 않았을 때만 본다.
            let InstallBlockReason: ToolMessage | null = null;

            if (Judgement.Issue != null)
            {
                InstallBlockReason = Tool.GetInstallBlockReason(Judgement);
            }

            Results.push({ Tool, Judgement, InstallBlockReason });
        }

        return Results;
    }

    // 설치. 도구 하나를 설치하고, 다시 점검하고, 안 되면 안내까지 끝낸 뒤에 다음 도구로 간다.
    // 이미 준비된 도구는 건드리지 않는다. 자동으로 설치할 수 없는 도구는 설치하지 않고 안내만 한다.
    // 진행과 안내는 값(ToolMessage)으로 넘긴다. 글로 바꾸는 것은 부르는 쪽(화면, 명령)이 한다.
    // 다른 창이나 명령이 설치하거나 지우고 있으면 시작하지 않는다 (ToolsBusy).
    public async InstallTools(Target: ToolTarget, Runner: CommandRunner, Listener: ToolInstallListener): Promise<ToolInstallOutcome[]>
    {
        return await this.WithToolLock(() => this.RunInstallTools(Target, Runner, Listener));
    }

    // 상태 보기. 도구마다 지금 알아낸 모습을 원본에 등록한 순서대로 돌려준다. 타입과 무관하다.
    // 찾아 둔 것으로만 만든다. 이 PC를 다시 보려면 먼저 RefreshTools를 부른다.
    public InspectTools(): ToolInspectionItem[]
    {
        const Items: ToolInspectionItem[] = [];

        for (const Tool of this.Tools.values())
        {
            Items.push({ Tool, Inspection: Tool.Inspect() });
        }

        return Items;
    }

    // 지우기. 이 프로그램이 설치해 둔 그 도구를 지우고, 그 도구를 다시 찾는다.
    // 다른 방법으로 깔린 것이 PATH에 있으면, 다시 찾은 뒤에는 그것이 보인다.
    // 다른 창이나 명령이 설치하거나 지우고 있으면 시작하지 않는다 (ToolsBusy).
    public async ResetTool(Id: ToolId, OnMessage: (Message: ToolMessage) => void): Promise<void>
    {
        const Tool = this.Tools.get(Id);

        if (Tool == null)
        {
            throw new Error(`Not a tool in the tool table: ${Id}`);
        }

        await this.WithToolLock(async () =>
        {
            // 7. 지우기
            await Tool.Uninstall(OnMessage);
            // 1. 찾기. 지운 뒤의 모습으로 다시 적어 둔다.
            await Tool.Find();
        });
    }

    // 아래는 부르는 쪽(화면, 명령, 만들기)과 흉내 도구, 테스트가 쓰는 것이다.

    // 이번 설정에서 Node.js가 맞춰야 하는 범위를 한 줄로. Node.js를 쓰지 않는 설정이거나 알아낸 범위가 없으면 null.
    public DescribeNodeEngineRanges(Target: ToolTarget): string | null
    {
        let IsNodeNeeded = false;

        for (const Tool of this.ListNeededTools(Target))
        {
            if (Tool.Id === 'node')
            {
                IsNodeNeeded = true;
            }
        }

        const Requirement = this.BuildJudgeContext(Target).NodeRequirement;

        if (IsNodeNeeded === false || Requirement == null || Requirement.Ranges.length === 0)
        {
            return null;
        }

        return NodeRequirementManager.GetInstance().FormatNodeEngineRanges(Requirement.Ranges);
    }

    // 원본에 있는 도구. 없는 Id이면 null.
    public FindTool(Id: ToolId): RequiredTool | null
    {
        return this.Tools.get(Id) ?? null;
    }

    // 같은 Id의 도구를 다른 객체로 바꿔 끼우고, 되돌리는 함수를 돌려준다. 원본과, 그 도구를 가리키는 타입의 표가 함께 바뀐다.
    // 개발 실행의 흉내(SimulatedTool)와 테스트가 쓴다. 이 PC를 속이지 않고도 "없는 도구", "있는 도구"를 만들 수 있다.
    public async ReplaceTool(Replacement: RequiredTool): Promise<() => void>
    {
        const Previous = this.Tools.get(Replacement.Id);

        if (Previous == null)
        {
            throw new Error(`Cannot replace a tool that is not in the tool table: ${Replacement.Id}`);
        }

        this.PutTool(Replacement);
        // 1. 찾기. 새로 들어온 도구에도 적어 둔 것이 있게 한다.
        await Replacement.Find();

        return () => this.PutTool(Previous);
    }

    // Node.js 범위를 알아 오는 것을 바꿔 끼운다. 이미 물어 둔 것은 버리고, 다음 초기화에서 새것으로 다시 묻는다.
    // 테스트가 네트워크를 쓰지 않으려고 쓴다.
    public UseNodeRangeSource(Source: NodeRangeSource): void
    {
        this.FindNodeRange = Source;
        this.NodeEngineRanges.clear();
        this.Initializing = null;
    }

    // 잠금 이름을 바꿔 끼운다. 테스트 파일은 프로세스마다 따로 돌아서, 같은 이름을 쓰면 서로의 설치와 지우기를 막는다.
    // 이 PC에서 켜 둔 앱의 잠금과도 부딪히지 않게 한다.
    public UseLockName(Name: string): void
    {
        this.LockName = Name;
    }

    // 찾기 전의 맞추기를 켜고 끈다. 테스트는 이 PC의 develop 폴더와 PATH를 건드리지 않도록 끈다. 맞추기를 보려는 테스트만 켠다.
    public UseReconcile(Enabled: boolean): void
    {
        this.IsReconcileEnabled = Enabled;
    }

    // 설치의 본체. 잠금 안에서 돈다.
    private async RunInstallTools(Target: ToolTarget, Runner: CommandRunner, Listener: ToolInstallListener): Promise<ToolInstallOutcome[]>
    {
        const Context = this.BuildJudgeContext(Target);
        const Checked = this.JudgeTools(Target);
        const Outcomes: ToolInstallOutcome[] = [];

        // 설치할 도구의 수. 진행 표시(몇 개 중 몇 번째)에 쓴다.
        let Total = 0;

        for (const Result of Checked)
        {
            if (Result.Judgement.Issue != null && Result.InstallBlockReason == null)
            {
                Total += 1;
            }
        }

        let Index = 0;

        for (const Result of Checked)
        {
            const Tool = Result.Tool;

            // 이미 준비된 도구는 건드리지 않는다.
            if (Result.Judgement.Issue == null)
            {
                Outcomes.push({ Tool, Judgement: Result.Judgement, InstallBlockReason: null, InstallError: null, Guide: null });
                continue;
            }

            // 자동으로 설치할 수 없으면 설치하지 않고 안내만 한다.
            if (Result.InstallBlockReason != null)
            {
                // 6. 직접 설치 안내
                const BlockedGuide = Tool.DescribeGuide(Result.Judgement, Result.InstallBlockReason, null);

                Outcomes.push({
                    Tool,
                    Judgement: Result.Judgement,
                    InstallBlockReason: Result.InstallBlockReason,
                    InstallError: null,
                    Guide: BlockedGuide,
                });
                continue;
            }

            // 사용자가 취소했으면 다음 도구로 가지 않는다.
            Runner.ThrowIfCancelled();

            Index += 1;
            Listener.OnToolStarted(Tool, Result.Judgement, Index, Total);

            // 4. 설치 실행
            // 설치가 실패로 끝나도 여기서 멈추지 않는다. 성공인지는 아래의 다시 점검이 정한다.
            let InstallError: ToolMessage | null = null;

            try
            {
                await Tool.Install(Result.Judgement, Context, { Runner, OnMessage: Listener.OnMessage, OnProgress: Listener.OnProgress });
            }
            catch (Problem)
            {
                // 사용자가 취소한 것이면 남은 도구로 넘어가지 않는다.
                if (Problem instanceof RunCancelledError)
                {
                    throw Problem;
                }

                // 도구가 멈춘 까닭은 그대로 쓰고, 도구가 구분하지 못한 실패는 오류의 말을 담는다.
                InstallError = { Key: 'Unexpected', Detail: String(Problem) };

                if (Problem instanceof Error)
                {
                    InstallError = { Key: 'Unexpected', Detail: Problem.message };
                }

                if (Problem instanceof ToolInstallError)
                {
                    InstallError = Problem.Reason;
                }
            }

            // 5. 다시 점검. 이 도구에 적어 둔 것도 이때 새것으로 바뀐다.
            const Judgement = await Tool.Verify(Context);

            // 6. 직접 설치 안내. 설치한 뒤에도 준비되지 않았을 때만 한다.
            let Guide: ToolMessage | null = null;

            if (Judgement.Issue != null)
            {
                Guide = Tool.DescribeGuide(Judgement, null, InstallError);
            }

            Outcomes.push({ Tool, Judgement, InstallBlockReason: null, InstallError, Guide });
        }

        return Outcomes;
    }


    // 맞추기. 도구마다 남은 임시 폴더를 치우고 PATH를 이 프로그램이 설치해 둔 것에 맞춘다 (RequiredTool.Reconcile).
    // 다른 곳이 설치하거나 지우고 있으면(잠금이 잡혀 있으면) 하지 않는다. 그 임시 폴더는 지금 쓰이는 중이다.
    // 맞추기는 되면 좋은 일이다. 실패해도 찾기는 한다. 무엇을 했는지는 따로 알리지 않는다.
    private async ReconcileTools(): Promise<void>
    {
        if (this.IsReconcileEnabled === false)
        {
            return;
        }

        const Work = this.RunReconcile();

        this.Reconciling = Work;

        try
        {
            await Work;
        }
        finally
        {
            if (this.Reconciling === Work)
            {
                this.Reconciling = null;
            }
        }
    }

    // 맞추기의 본체. 잠금을 잡지 못하면(다른 곳이 작업 중이거나, 잠금을 만들지 못하면) 하지 않는다.
    private async RunReconcile(): Promise<void>
    {
        let Lock: HeldLock | null = null;

        try
        {
            Lock = await TryAcquireLock(this.LockName);
        }
        catch
        {
            return;
        }

        if (Lock == null)
        {
            return;
        }

        try
        {
            for (const Tool of this.Tools.values())
            {
                try
                {
                    await Tool.Reconcile(() => undefined);
                }
                catch
                {
                    // 이 도구는 다음 맞추기에서 다시 해 본다.
                }
            }
        }
        finally
        {
            await Lock.Release();
        }
    }

    // 설치, 지우기, 맞추기는 이 PC에서 한 번에 하나만 한다. 화면과 명령(에이전트)이 따로 돌 수 있어서 프로세스 사이에서 잠근다.
    // 잡혀 있으면 기다리지 않고 멈춘다. 이 앱이 강제로 꺼져도 잠금은 OS가 풀어 준다.
    // 이 프로세스의 맞추기(다시 확인, 만들기 직전의 찾기)가 잠금을 잡고 있으면 그것이 끝나기를 기다린다. 남이 잡은 것으로 보지 않는다.
    private async WithToolLock<T>(Work: () => Promise<T>): Promise<T>
    {
        if (this.Reconciling != null)
        {
            await this.Reconciling;
        }

        const Lock: HeldLock | null = await TryAcquireLock(this.LockName);

        if (Lock == null)
        {
            throw new ToolInstallError({ Key: 'ToolsBusy' });
        }

        this.ActiveWorkCount += 1;

        try
        {
            return await Work();
        }
        finally
        {
            this.ActiveWorkCount -= 1;
            await Lock.Release();
        }
    }

    // 도구 찾기와 Node.js 범위 묻기는 서로 기다릴 일이 없어서 함께 돌린다.
    private async RunInitialize(): Promise<void>
    {
        await Promise.all([this.CheckTools(), this.LoadNodeEngineRanges()]);
    }

    // 타입과 추가 기능이 설치하는 패키지들이 요구하는 Node.js 범위를 한꺼번에 물어 둔다.
    // 요구 버전을 이 도구에 적어 두지 않고 켤 때마다 묻는다. 프레임워크가 요구 버전을 올려도 이 도구를 고칠 필요가 없게 하려는 것이다.
    // 답을 받지 못한 패키지는 비워 둔다. 그때는 타입마다 조사해 둔 가장 낮은 버전(node_minimum)으로만 판단한다.
    private async LoadNodeEngineRanges(): Promise<void>
    {
        const Rules = NodeRequirementManager.GetInstance();
        const Packages = this.ListNodeRequirementPackages();
        const Answers = await Promise.all(Packages.map((PackageName) => this.FindNodeRange(PackageName, RegistryTimeoutMs)));

        for (let Index = 0; Index < Packages.length; Index += 1)
        {
            const Answer = Answers[Index];

            if (Answer == null)
            {
                continue;
            }

            // 범위로 읽히지 않는 값은 버린다.
            const Range = Rules.ParseEngineRange([JSON.stringify(Answer)]);

            if (Range != null)
            {
                this.NodeEngineRanges.set(Packages[Index], Range);
            }
        }
    }

    // 어느 타입과 추가 기능에서든 물을 수 있는 패키지 전체.
    private ListNodeRequirementPackages(): string[]
    {
        const Catalog = CatalogManager.GetInstance();
        const AllAddons = AddonDataManager.GetInstance().Infos.map((Info) => Info.Key);
        const Names = new Set<string>();

        for (const Info of ProjectTypeDataManager.GetInstance().Infos)
        {
            for (const PackageName of Catalog.ListNodeRequirementPackages(Info.Key, AllAddons))
            {
                Names.add(PackageName);
            }
        }

        return Array.from(Names);
    }

    // 판정에 넘길 바깥 정보. 고른 타입과 추가 기능이 설치하는 패키지의 범위를, 물어 둔 것에서 골라 담는다.
    private BuildJudgeContext(Target: ToolTarget): ToolJudgeContext
    {
        const Catalog = CatalogManager.GetInstance();
        const Ranges: NodeEngineRange[] = [];

        for (const PackageName of Catalog.ListNodeRequirementPackages(Target.ProjectType, Target.Addons))
        {
            const Range = this.NodeEngineRanges.get(PackageName);

            if (Range != null)
            {
                Ranges.push({ Package: PackageName, Range });
            }
        }

        return { NodeRequirement: { Ranges, Minimum: Catalog.FindNodeMinimum(Target.ProjectType) } };
    }

    // 고른 타입의 표에서, 이번 설정에 필요한 도구만 고른다. 표에 적은 순서대로다.
    // 스스로 필요한 도구와, 필요한 도구가 함께 필요로 하는 도구(DependsOn)다.
    private ListNeededTools(Target: ToolTarget): RequiredTool[]
    {
        const TypeTools = this.FindToolTable(Target.ProjectType);
        const Needed: RequiredTool[] = [];

        for (const Tool of TypeTools.values())
        {
            if (Tool.IsNeeded(Target) || this.IsDependedOn(TypeTools, Tool, Target))
            {
                Needed.push(Tool);
            }
        }

        return Needed;
    }

    // 같은 표의 다른 도구가 이번 설정에 필요하고, 그 도구가 이 도구를 함께 필요로 하는지.
    private IsDependedOn(TypeTools: Map<ToolId, RequiredTool>, Tool: RequiredTool, Target: ToolTarget): boolean
    {
        for (const Other of TypeTools.values())
        {
            if (Other.IsNeeded(Target) && Other.DependsOn.includes(Tool.Id))
            {
                return true;
            }
        }

        return false;
    }

    // 타입의 이름으로 그 타입의 표를 고른다. 표가 없는 타입이면 조용히 넘어가지 않고 알린다.
    private FindToolTable(ProjectType: string): Map<ToolId, RequiredTool>
    {
        switch (ProjectType)
        {
            case 'nodejs-front':
                return this.NodeTools;
            case 'wxt-browser-extension':
                return this.WxtTools;
            case 'electron-desktop':
                return this.ElectronTools;
            case 'flutter-desktop':
                return this.FlutterDesktopTools;
            case 'flutter-mobile':
                return this.FlutterMobileTools;
            default:
                throw new Error(`No tool table for this type: ${ProjectType}`);
        }
    }

    // 원본에 도구를 넣는다. 도구가 가진 Id를 열쇠로 쓴다. 열쇠를 따로 적지 않으므로 열쇠와 도구가 어긋나지 않는다.
    private Register(Tool: RequiredTool): void
    {
        this.Tools.set(Tool.Id, Tool);
    }

    // 타입의 표에 도구를 넣는다. 원본에 있는 그 객체를 그대로 넣는다. 원본에 없는 도구를 적었으면 알린다.
    private Require(TypeTools: Map<ToolId, RequiredTool>, Id: ToolId): void
    {
        const Tool = this.Tools.get(Id);

        if (Tool == null)
        {
            throw new Error(`A type table lists a tool that is not in the tool table: ${Id}`);
        }

        TypeTools.set(Id, Tool);
    }

    // 원본과, 같은 Id를 가진 타입의 표의 칸을 이 객체로 바꾼다. 표 안의 순서는 그대로다.
    private PutTool(Tool: RequiredTool): void
    {
        this.Tools.set(Tool.Id, Tool);

        for (const TypeTools of [this.NodeTools, this.WxtTools, this.ElectronTools, this.FlutterDesktopTools, this.FlutterMobileTools])
        {
            if (TypeTools.has(Tool.Id))
            {
                TypeTools.set(Tool.Id, Tool);
            }
        }
    }
}
