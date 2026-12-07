import {
    OnProcessInterrupt,
    ResolveCurrentDirectory,
    ResolveEngineRoot,
    ResolveExecutableName,
    WriteProgressLine,
} from '@/core/infra/DesktopApp';
import { IsAbsolutePath, JoinPath, ResolveUserPath } from '@/core/infra/FileSystemAdapter';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import { ToolIds } from '@/define/ToolTypes';
import { SayMessage } from '@/core/localization/MessageTable';
import type { GenerationMessage, ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import { TaskStrings } from '@/managers/bootstrap_task_manager/BootstrapTaskStrings';
import type {
    ProjectTaskOptions,
    ProjectTaskResult,
    TaskEnvironment,
    ToolStatusTaskResult,
    ToolTaskResult,
    ToolTaskTarget,
    TypeListing,
} from '@/managers/bootstrap_task_manager/BootstrapTaskManagerTypes';
import { GenerationValidationError } from '@/managers/generation_manager/GenerationErrors';
import { GenerationManager } from '@/managers/generation_manager/GenerationManager';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import { ToolInstallError } from '@/managers/tool_install_manager/tools/RequiredTool';
import type {
    ToolCheckResult,
    ToolInspectionItem,
    ToolInstallOutcome,
    ToolItem,
    ToolStatusItem,
    ToolTarget,
} from '@/managers/tool_install_manager/ToolInstallManagerTypes';

export const TaskExitSuccess = 0;
export const TaskExitFailure = 1;
export const TaskExitUsage = 2;

// 브라우저 확장의 화면으로 고를 수 있는 것.
export const WxtUiEntryChoices = ['popup', 'sidepanel', 'options', 'newtab'];

// 타입과 추가 기능을 확인하고, 도구에 대해 적어 둔 것을 지금의 PC에 맞춘다.
// 잘못된 값이면 이유를 출력하고 종료 코드를 돌려준다. 맞으면 추가 기능을 정리한 대상을 돌려준다.
async function ResolveToolTarget(Environment: TaskEnvironment, Target: ToolTaskTarget): Promise<ToolTarget | number>
{
    const Catalog = CatalogManager.GetInstance();

    if (Catalog.IsSupportedProjectType(Target.ProjectType) === false)
    {
        Environment.Write(`Unsupported project type: ${Target.ProjectType}`);
        return TaskExitUsage;
    }

    const Addons = Catalog.NormalizeAddons(Target.Addons);

    try
    {
        Catalog.ValidateAddons(Target.ProjectType, Addons);
    }
    catch (Problem)
    {
        if (Problem instanceof GenerationValidationError)
        {
            Environment.Write(SayMessage(TaskStrings.GenerationMessages, Problem.Reason));
            return TaskExitFailure;
        }

        throw Problem;
    }

    const Resolved: ToolTarget = { ...Target, Addons };
    const Tools = ToolInstallManager.GetInstance();

    // 명령으로 확인을 시켰으므로 도구를 다시 찾는다. 떠 있는 앱이 이 명령을 받았을 때, 앱을 켠 뒤에 설치한 도구도 보이게 한다.
    await Tools.RefreshTools();

    const Ranges = Tools.DescribeNodeEngineRanges(Resolved);

    if (Ranges != null)
    {
        Environment.Write(`Node.js version required (npm): ${Ranges}`);
    }

    return Resolved;
}

// 도구 쪽이 알린 값 하나를 명령에 보일 영어 한 줄로 바꾼다.
function SayToolMessage(Message: ToolMessage): string
{
    return SayMessage(TaskStrings.ToolMessages, Message);
}

// 생성 쪽이 알린 값 하나를 명령에 보일 영어로 바꾼다. 여러 줄일 수 있다.
function SayGenerationMessage(Message: GenerationMessage): string
{
    return SayMessage(TaskStrings.GenerationMessages, Message);
}

// 판단이나 설치의 결과 하나를, 명령의 답에 담는 값만으로 된 모양으로 바꾼다. 준비되지 않은 까닭은 영어 한 줄로 담는다.
function ToItem(Result: ToolCheckResult | ToolInstallOutcome): ToolItem
{
    let Issue: string | null = null;

    if (Result.Judgement.Issue != null)
    {
        Issue = SayToolMessage(Result.Judgement.Issue);
    }

    return {
        Id: Result.Tool.Id,
        Name: Result.Tool.Name,
        ShortName: Result.Tool.ShortName,
        Commands: Result.Tool.Commands,
        DownloadUrl: Result.Tool.GuideUrl,
        MinimumVersion: Result.Tool.MinimumVersion,
        Issue,
        IsOutdated: Result.Judgement.IsOutdated,
    };
}

function WriteToolStatuses(Environment: TaskEnvironment, Items: ToolItem[]): void
{
    // 프레임워크 초기화와 Git을 모두 끄면 필요한 도구가 없다.
    if (Items.length === 0)
    {
        Environment.Write('No tools are needed for this setup.');
    }

    Items.forEach((Item) =>
    {
        Environment.Write(Item.Issue == null
            ? `Ready    ${Item.ShortName}`
            : `Missing  ${Item.ShortName} - ${Item.Issue} (${Item.DownloadUrl})`);
    });
}

// 상태 보기의 결과 하나를, 명령의 답에 담는 값만으로 된 모양으로 바꾼다.
function ToStatusItem(Item: ToolInspectionItem): ToolStatusItem
{
    return {
        Id: Item.Tool.Id,
        Name: Item.Tool.Name,
        ShortName: Item.Tool.ShortName,
        Presence: Item.Inspection.Presence,
        Version: Item.Inspection.Version,
        Location: Item.Inspection.Location,
        IsInstalledHere: Item.Inspection.IsInstalledHere,
    };
}

// 도구마다 한 줄: 상태, 이름, 버전, 위치, 이 앱이 설치해 둔 것인지.
function WriteToolPresence(Environment: TaskEnvironment, Items: ToolStatusItem[]): void
{
    const Labels: Record<ToolStatusItem['Presence'], string> = {
        ready: 'Ready',
        missing: 'Missing',
        unanswered: 'No answer',
        unlisted: 'Not on PATH',
    };

    Items.forEach((Item) =>
    {
        const Parts = [Labels[Item.Presence], Item.ShortName];

        if (Item.Version != null)
        {
            Parts.push(Item.Version);
        }

        if (Item.Location != null)
        {
            Parts.push(`- ${Item.Location}`);
        }

        if (Item.IsInstalledHere)
        {
            Parts.push('(installed by this app)');
        }

        Environment.Write(Parts.join('  '));
    });
}

function ListMissingToolIds(Items: ToolItem[]): ToolId[]
{
    return Items.filter((Item) => Item.Issue != null).map((Item) => Item.Id);
}

// 없는 도구 가운데 이 PC에서 자동으로 설치할 수 있는 것이 있을 때, 같은 설정으로 설치하는 명령. 없으면 null.
// 프레임워크 초기화와 Git은 기본으로 켜져 있어서, 껐을 때만 인자가 붙는다.
function BuildInstallCommand(Environment: TaskEnvironment, Target: ToolTaskTarget, MissingToolIds: ToolId[]): string | null
{
    const Tools = ToolInstallManager.GetInstance();
    let CanInstallAny = false;

    // 판단만 하므로 이 PC를 다시 들여다보지 않는다.
    for (const Result of Tools.JudgeTools(Target))
    {
        if (MissingToolIds.includes(Result.Tool.Id) && Result.InstallBlockReason == null)
        {
            CanInstallAny = true;
        }
    }

    if (CanInstallAny === false)
    {
        return null;
    }

    return [
        Environment.ExecutableName,
        'call',
        'Tool.Install',
        `--ProjectType=${Target.ProjectType}`,
        ...(Target.InitFramework ? [] : ['--Framework=false']),
        ...(Target.Git ? [] : ['--Git=false']),
        ...(Target.Addons.length > 0 ? [`--Addons=${Target.Addons.join(',')}`] : []),
    ].join(' ');
}

// 확인(Tool.Check) → 설치(Tool.Install) → 만들기(Project.Create)가 출력만 따라가도 이어지게, 설치하는 명령을 한 줄로 알려준다.
function WriteInstallHint(Environment: TaskEnvironment, InstallCommand: string | null): void
{
    if (InstallCommand != null)
    {
        Environment.Write(`Install: ${InstallCommand}`);
    }
}

// 명령으로 시킨 일을 순서대로 한다: 프로젝트 만들기, 필요한 도구의 확인과 설치, 타입 목록.
// 화면의 "프로젝트 만들기"와 같은 Manager들을 쓴다. 진행 상황은 환경의 Write로 한 줄씩 내보내고, 결과는 돌려준다.
// 명령 Manager(managers/command)가 부른다. 일을 실행할 환경(어디서 실행됐는지, 외부 명령을 누가 돌리는지, 진행 상황이 어디로 나가는지)도 여기서 만든다.
export class BootstrapTaskManager extends Manager
{
    public readonly Type = ManagerType.Conductor;

    // 지금 일을 하고 있는 환경의 외부 명령 실행기. Ctrl+C를 받으면 이들을 멈춘다.
    private readonly ActiveRunners = new Set<ProcessRunner>();
    // Ctrl+C 처리는 처음 한 번만 건다.
    private IsInterruptHooked = false;

    // 명령으로 시킨 일을 실행할 환경을 만든다. 진행 상황은 표준 오류로 나가고, Lines에도 모인다 (실패했을 때 까닭을 답에 담으려고).
    public OpenEnvironment(Lines: string[]): TaskEnvironment
    {
        const Runner = new ProcessRunner();

        // Ctrl+C를 받으면 실행 중인 외부 명령까지 끝낸다.
        this.ActiveRunners.add(Runner);

        if (this.IsInterruptHooked === false)
        {
            OnProcessInterrupt(() => this.ActiveRunners.forEach((Active) => Active.Cancel()));
            this.IsInterruptHooked = true;
        }

        return {
            EngineRoot: ResolveEngineRoot(),
            CurrentDirectory: ResolveCurrentDirectory(),
            ExecutableName: ResolveExecutableName(),
            Runner,
            Write: (Line: string) =>
            {
                Lines.push(Line);
                WriteProgressLine(Line);
            },
        };
    }

    // 일이 끝났다. 이 환경에서 더는 멈출 것이 없다.
    public CloseEnvironment(Environment: TaskEnvironment): void
    {
        this.ActiveRunners.forEach((Active) =>
        {
            if (Active === Environment.Runner)
            {
                this.ActiveRunners.delete(Active);
            }
        });
    }

    // 만들 위치가 어디서 실행해도 같은 곳을 가리키는지. 떠 있는 앱으로 넘어간 명령은 그 앱의 프로세스에서 실행되므로, 상대 경로는 받지 않는다.
    public IsAbsoluteTarget(TargetPath: string): boolean
    {
        return IsAbsolutePath(TargetPath);
    }

    // 타입과 그 타입에 쓸 수 있는 추가 기능의 목록. 템플릿 폴더를 찾지 못하면 이유를 내보내고 null을 돌려준다.
    public ListTypes(Environment: TaskEnvironment): TypeListing | null
    {
        const Catalog = CatalogManager.GetInstance().BuildCatalog(Environment.EngineRoot, Environment.CurrentDirectory);

        if (Catalog.IsEngineFound === false)
        {
            Environment.Write(`Template folder not found: ${Environment.EngineRoot}`);
            return null;
        }

        // 명령에 쓰는 이름(nodejs-front 등)만으로는 무엇인지 알기 어렵다. 사람이 읽는 이름을 함께 준다 (명령의 표).
        return {
            ProjectTypes: Catalog.ProjectTypes.map((ProjectType) => ({
                Id: ProjectType,
                Label: TaskStrings.TypeLabels[ProjectType] ?? ProjectType,
                Addons: Catalog.Addons.filter((Addon) => Addon.ProjectTypes.includes(ProjectType)).map((Addon) => Addon.Id),
            })),
            // 이름만으로는 언제 넣어야 하는지 알기 어렵다 (예: Cloudflare에 배포하려면 cloudflare-workers). 설정의 설명을 함께 준다.
            Addons: Catalog.Addons.map((Addon) => ({
                Id: Addon.Id,
                Label: Addon.Label,
                Summary: TaskStrings.AddonSummaries[Addon.Id] ?? '',
                ProjectTypes: Addon.ProjectTypes,
            })),
        };
    }

    // 지금 설정에 필요한 도구가 준비됐는지 본다.
    public async CheckTools(Environment: TaskEnvironment, Target: ToolTaskTarget): Promise<ToolTaskResult>
    {
        const Resolved = await ResolveToolTarget(Environment, Target);

        if (typeof Resolved === 'number')
        {
            return { ExitCode: Resolved, Items: [], InstallCommand: null };
        }

        const Tools = ToolInstallManager.GetInstance();
        const Items = Tools.JudgeTools(Resolved).map(ToItem);
        const InstallCommand = BuildInstallCommand(Environment, Resolved, ListMissingToolIds(Items));

        WriteToolStatuses(Environment, Items);
        WriteInstallHint(Environment, InstallCommand);

        return {
            ExitCode: Items.some((Item) => Item.Issue != null) ? TaskExitFailure : TaskExitSuccess,
            Items,
            InstallCommand,
        };
    }

    // 도구마다 이 PC에서의 지금 모습을 보여 준다. 만들 프로젝트와 무관하다. 도구를 다시 찾은 뒤에 본다.
    public async StatusTools(Environment: TaskEnvironment): Promise<ToolStatusTaskResult>
    {
        const Tools = ToolInstallManager.GetInstance();

        await Tools.RefreshTools();

        const Items = Tools.InspectTools().map(ToStatusItem);

        WriteToolPresence(Environment, Items);

        return { ExitCode: TaskExitSuccess, Items, Problem: null };
    }

    // 이 앱이 설치해 둔 도구 하나를 지우고, 지운 뒤의 모습을 보여 준다. 화면의 도구 상태 창에서 지우기와 같은 일을 한다.
    public async ResetTool(Environment: TaskEnvironment, ToolName: string): Promise<ToolStatusTaskResult>
    {
        if ((ToolIds as string[]).includes(ToolName) === false)
        {
            Environment.Write(`Unknown tool: ${ToolName} (one of ${ToolIds.join(', ')})`);
            return { ExitCode: TaskExitUsage, Items: [], Problem: null };
        }

        const Tools = ToolInstallManager.GetInstance();

        await Tools.RefreshTools();

        let ExitCode = TaskExitSuccess;
        let Reason: string | null = null;

        try
        {
            await Tools.ResetTool(ToolName as ToolId, (Message) => Environment.Write(SayToolMessage(Message)));
        }
        catch (Problem)
        {
            ExitCode = TaskExitFailure;
            Reason = String(Problem);

            if (Problem instanceof ToolInstallError)
            {
                Reason = SayToolMessage(Problem.Reason);
            }
            else if (Problem instanceof Error)
            {
                Reason = Problem.message;
            }

            Environment.Write(Reason);
        }

        const Items = Tools.InspectTools().map(ToStatusItem);

        WriteToolPresence(Environment, Items);

        return { ExitCode, Items, Problem: Reason };
    }

    // 지금 설정에 필요한데 없는 도구를 차례로 설치한다. 화면의 설치 버튼과 같은 일을 한다.
    // 이미 준비된 도구는 건드리지 않는다. 자동으로 설치할 수 없는 것은 방법만 알려준다.
    // 한 도구의 설치가 실패해도 남은 도구는 설치한다. 성공인지는 설치한 뒤에 다시 점검한 결과로 정한다.
    public async InstallTools(Environment: TaskEnvironment, Target: ToolTaskTarget): Promise<ToolTaskResult>
    {
        const Resolved = await ResolveToolTarget(Environment, Target);

        if (typeof Resolved === 'number')
        {
            return { ExitCode: Resolved, Items: [], InstallCommand: null };
        }

        const Tools = ToolInstallManager.GetInstance();
        const Missing = Tools.JudgeTools(Resolved).filter((Result) => Result.Judgement.Issue != null);

        if (Missing.length === 0)
        {
            Environment.Write('Nothing to install.');
        }

        Missing.filter((Result) => Result.InstallBlockReason != null).forEach((Result) =>
        {
            Environment.Write(`Automatic install is not supported: ${Result.Tool.Name} (${Result.Tool.GuideUrl})`);

            if (Result.InstallBlockReason != null)
            {
                Environment.Write(`  ${SayToolMessage(Result.InstallBlockReason)}`);
            }
        });

        let Outcomes: ToolInstallOutcome[] = [];

        try
        {
            Outcomes = await Tools.InstallTools(
                Resolved,
                Environment.Runner,
                {
                    OnToolStarted: (Tool, Judgement, Index, Total) =>
                    {
                        Environment.Write(`${Judgement.IsOutdated ? 'Updating' : 'Installing'} ${Tool.ShortName} (${Index}/${Total})`);
                    },
                    OnMessage: (Message) => Environment.Write(SayToolMessage(Message)),
                    // 진행률 줄은 설치기가 직접 알린다 (내려받기는 10%마다 하나). 여기서 따로 남기지 않는다.
                    OnProgress: () => undefined,
                },
            );
        }
        catch (Problem)
        {
            // 시작하지 못한 까닭(다른 곳에서 설치하거나 지우는 중)은 알리고 실패로 끝낸다. 그 밖의 것은 그대로 올린다.
            if (Problem instanceof ToolInstallError === false)
            {
                throw Problem;
            }

            Environment.Write(SayToolMessage(Problem.Reason));

            return { ExitCode: TaskExitFailure, Items: Tools.JudgeTools(Resolved).map(ToItem), InstallCommand: null };
        }

        // 설치한 뒤의 상태를 그대로 보여준다. 여기서 모두 준비됨이면 만들 수 있다.
        const After = Outcomes.map(ToItem);

        WriteToolStatuses(Environment, After);

        // 설치를 해 봤는데도 준비되지 않은 도구는, 왜 그런지와 직접 설치하는 곳을 알린다.
        for (const Outcome of Outcomes)
        {
            if (Outcome.Guide != null && Outcome.InstallBlockReason == null)
            {
                Environment.Write(SayToolMessage(Outcome.Guide));
                Environment.Write(`To install it yourself: ${Outcome.Tool.GuideUrl}`);
            }
        }

        return {
            ExitCode: After.some((Item) => Item.Issue != null) ? TaskExitFailure : TaskExitSuccess,
            Items: After,
            InstallCommand: null,
        };
    }

    // 프로젝트를 만든다. IsPreview면 만들지 않고 과정만 내보낸다.
    public async CreateProject(Environment: TaskEnvironment, Options: ProjectTaskOptions, IsPreview: boolean): Promise<ProjectTaskResult>
    {
        const TargetPath = Options.TargetPath ?? Environment.CurrentDirectory;
        const ProjectRoot = JoinPath(ResolveUserPath(TargetPath), Options.ProjectName);

        if (WxtUiEntryChoices.includes(Options.WxtUiEntry) === false)
        {
            Environment.Write(`Screen must be one of ${WxtUiEntryChoices.join(', ')}.`);
            return { ExitCode: TaskExitUsage, ProjectRoot, Warnings: [], WarningsFile: null };
        }

        const Result = await GenerationManager.GetInstance().Run({
            EngineRoot: Environment.EngineRoot,
            Request: {
                ProjectType: Options.ProjectType,
                ProjectName: Options.ProjectName,
                TargetPath,
                UseExistingRoot: Options.UseExistingRoot,
                InitFramework: Options.InitFramework,
                Git: Options.Git,
                DryRun: IsPreview,
                WxtUiEntry: Options.WxtUiEntry,
                Addons: Options.Addons,
            },
            // 생성 쪽이 알린 값을 영어로 바꿔 줄마다 내보낸다. 실행 기록(log/bootstrap.log)도 같은 영어로 남는다.
            Reporter: {
                Message: (Message) => SayGenerationMessage(Message).split('\n').forEach((Line) => Environment.Write(Line)),
                Say: SayGenerationMessage,
                StepStarted: () => undefined,
                StepFinished: () => undefined,
            },
            Runner: Environment.Runner,
        });

        // 도구가 없어서 멈췄을 때만, 같은 설정으로 설치하는 명령을 알려준다. 무엇이 없는지는 생성 결과가 알려 준다.
        // 다른 이유로 실패한 뒤에는 도구를 다시 조사하지 않는다. 전에는 이름이 틀린 실패 뒤에도 npm 조회가 한 번 더 돌았고,
        // 설정 파일을 읽지 못한 실패 뒤에는 같은 예외가 한 번 더 났다.
        if (Result.MissingToolIds.length > 0)
        {
            WriteInstallHint(Environment, BuildInstallCommand(Environment, {
                ProjectType: Options.ProjectType,
                InitFramework: Options.InitFramework,
                Git: Options.Git,
                Addons: CatalogManager.GetInstance().NormalizeAddons(Options.Addons),
            }, Result.MissingToolIds));
        }

        // 끝내지 못한 일이 있어도 만들기는 성공이다. 무엇이 남았는지는 경고의 글과 경고 문서가 알린다.
        return {
            ExitCode: Result.ExitCode,
            ProjectRoot,
            Warnings: Result.Warnings.map(SayGenerationMessage),
            WarningsFile: Result.WarningsFile,
        };
    }
}
