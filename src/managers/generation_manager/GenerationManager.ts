import { EngineProfile } from '@/core/config/RuntimeProfile';
import {
    EnsureDirectory,
    IsDirectory,
    JoinPath,
    ParentDirectory,
    PathExists,
    RelativePath,
    ResolveUserPath,
    WriteText,
} from '@/core/infra/FileSystemAdapter';
import { CommandFailedError, MissingToolError, RunCancelledError } from '@/core/infra/ProcessErrors';
import type { GenerationMessage, GenerationSummary, GenerationWarning, MissingToolItem } from '@/define/MessageTypes';
import { FlutterProjectTypes, WarningsFilePath, WxtProjectType } from '@/define/GenerationTypes';
import type { ToolId } from '@/define/ToolTypes';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import {
    GenerationValidationError,
    MissingFileError,
    PrerequisiteMissingError,
    ProjectRootExistsError,
} from '@/managers/generation_manager/GenerationErrors';
import type {
    GenerationContext,
    GenerationRequest,
    GenerationRunInput,
    GenerationRunResult,
} from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { ProjectBuilderManager } from '@/managers/project_builder_manager/ProjectBuilderManager';
import type { ProjectBuildSummary } from '@/managers/project_builder_manager/ProjectBuilderManagerTypes';
import { ProjectNameRuleManager } from '@/managers/project_name_rule_manager/ProjectNameRuleManager';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';

// 생성의 종료 코드. 명령의 종료 코드로 그대로 나간다.
export const ExitCodeSuccess = 0;
export const ExitCodeFailure = 1;
export const ExitCodeUnsupportedType = 2;

// 경고 문서(WarningsFilePath)의 글. 머리말은 만든 프로젝트에 넣는 글이라 여기에 둔다 (MessageTypes는 화면과 명령의 말만 둔다).
// 항목은 실행한 쪽의 말로 바꾼 경고 하나씩이다 (실행 기록 log/bootstrap.log와 같다).
export function BuildWarningsDocument(Items: string[]): string
{
    const Lines = [
        '# 생성 경고',
        '',
        '프로젝트를 만들 때 생성기가 끝내지 못한 일의 목록이다. 프로젝트는 끝까지 만들어졌다.',
        '항목마다 생성기가 하려던 일과 하지 못한 까닭이 있다. 공용 코어 문서(`AgentWorks/docs/project-rules/ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`) 21절에 따라 처리한다.',
        '항목 하나를 처리하면 그 항목(`## 번호` 줄부터 다음 `## 번호` 줄 앞까지, 마지막 항목은 파일 끝까지)을 이 목록에서 지운다. 목록이 다 처리되었으면 이 파일을 지운다.',
        '처리한 내용은 작업을 마칠 때 사용자에게 보고한다.',
        ...Items.flatMap((Item, Index) => ['', `## ${Index + 1}`, '', Item]),
    ];

    return `${Lines.join('\n')}\n`;
}

// 프로젝트 생성 전체를 지휘한다. 순서만 정하고, 실제 일은 기능별 매니저가 한다.
// 앱의 "프로젝트 만들기"와 명령 실행(create, preview)이 모두 이 Run을 부른다.
// 요청을 검사하고 도구와 폴더를 확인한 뒤, 타입을 ProjectBuilderManager에 보내 그 타입의 단계를 실행하게 한다.
// 생성 쪽은 문장을 만들지 않는다. 한 일과 멈춘 까닭은 값(GenerationMessage)으로 알리고, 화면과 명령이 각자의 말로 바꾼다.
export class GenerationManager extends Manager
{
    public readonly Type = ManagerType.Conductor;

    private readonly Catalog = CatalogManager.GetInstance();
    private readonly Builders = ProjectBuilderManager.GetInstance();

    public async Run(Input: GenerationRunInput): Promise<GenerationRunResult>
    {
        const Reporter = Input.Reporter;
        const Journal: GenerationMessage[] = [];
        const Warnings: GenerationWarning[] = [];
        const Record = (Message: GenerationMessage) =>
        {
            Journal.push(Message);
            Reporter.Message(Message);
        };

        try
        {
            // 타입과 애드온의 데이터는 코드와 함께 묶여 있다. 폴더에서 찾아야 하는 것은 템플릿이다.
            if (this.Catalog.IsEngineFound(Input.EngineRoot) === false)
            {
                throw new MissingFileError(`Missing templates: ${JoinPath(Input.EngineRoot, EngineProfile.TypeTemplatesPath)}`);
            }

            if (this.Catalog.IsSupportedProjectType(Input.Request.ProjectType) === false)
            {
                Reporter.Message({ Key: 'UnsupportedType', ProjectType: Input.Request.ProjectType });
                return { ExitCode: ExitCodeUnsupportedType, WasCancelled: false, MissingToolIds: [], Warnings: [], WarningsFile: null };
            }

            const Request: GenerationRequest = {
                ...Input.Request,
                Addons: this.Catalog.NormalizeAddons(Input.Request.Addons),
            };

            // 0. 만들기 전 검사. 아무것도 만들거나 실행하기 전에 한다.
            this.ValidateProjectName(Request);
            this.Builders.Validate(Request.ProjectType, Request);
            this.Catalog.ValidateAddons(Request.ProjectType, Request.Addons);

            const Context: GenerationContext = {
                EngineRoot: Input.EngineRoot,
                Request,
                ProjectRoot: JoinPath(ResolveUserPath(Request.TargetPath), Request.ProjectName),
                Runner: Input.Runner,
                Log: (Message: GenerationMessage) => Record({ Key: 'BootstrapLine', Line: Message }),
                Emit: (Line: string) => Reporter.Message({ Key: 'Output', Text: Line }),
                Warn: (Warning: GenerationWarning) =>
                {
                    Warnings.push(Warning);
                    Record({ Key: 'BootstrapLine', Line: Warning });
                },
            };

            Context.Log({ Key: 'ProjectType', ProjectType: Request.ProjectType });
            Context.Log({ Key: 'ProjectRoot', ProjectRoot: Context.ProjectRoot });

            // 만들기 전에 필요한 도구와, 프로젝트 폴더를 놓을 자리를 확인한다.
            await this.EnsureToolsReady(Context);
            this.EnsureProjectRoot(Context);

            // 타입을 보내 그 타입의 단계(1~7)를 차례로 실행한다.
            const Summary = await this.Builders.Build(Request.ProjectType, Context, Reporter);
            let WarningsFile: string | null = null;

            // 끝내지 못한 일이 있으면 만든 프로젝트에 경고 문서로 남긴다. 그 프로젝트의 에이전트가 먼저 읽고 처리한다.
            if (Warnings.length > 0 && Request.DryRun === false)
            {
                WriteText(JoinPath(Context.ProjectRoot, ...WarningsFilePath.split('/')), BuildWarningsDocument(Warnings.map((Warning) => Reporter.Say(Warning))));
                WarningsFile = WarningsFilePath;
            }

            Record({ Key: 'Summary', Summary: this.BuildSummary(Context, Summary, Warnings.length, WarningsFile) });
            Context.Log({ Key: 'Finished' });

            // 실행 기록은 실행한 쪽의 말로 남긴다 (화면은 한국어, 명령은 영어).
            if (Request.DryRun === false)
            {
                WriteText(JoinPath(Context.ProjectRoot, 'log', 'bootstrap.log'), `${Journal.map((Message) => Reporter.Say(Message)).join('\n').trimEnd()}\n`);
            }

            return { ExitCode: ExitCodeSuccess, WasCancelled: false, MissingToolIds: [], Warnings, WarningsFile };
        }
        catch (Problem)
        {
            if (Problem instanceof RunCancelledError)
            {
                Reporter.Message({ Key: 'Cancelled' });
                return { ExitCode: ExitCodeFailure, WasCancelled: true, MissingToolIds: [], Warnings: [], WarningsFile: null };
            }

            Reporter.Message(this.DescribeFailure(Problem, Input.Request.ProjectType));

            return {
                ExitCode: ExitCodeFailure,
                WasCancelled: false,
                MissingToolIds: Problem instanceof PrerequisiteMissingError ? Problem.ToolIds : [],
                Warnings: [],
                WarningsFile: null,
            };
        }
    }

    // 이름 규칙은 화면과 같은 것을 쓴다 (ProjectNameRules). 프레임워크 도구가 영어 오류로 뒤늦게 실패하기 전에 여기서 알린다.
    private ValidateProjectName(Request: GenerationRequest): void
    {
        const Name = Request.ProjectName;
        const Issue = ProjectNameRuleManager.GetInstance().FindProjectNameIssue(Request.ProjectType, Name);

        if (Issue === 'NpmUppercase')
        {
            throw new GenerationValidationError({ Key: 'NameUppercase', ProjectType: Request.ProjectType, Name });
        }

        if (Issue === 'NpmCharset')
        {
            throw new GenerationValidationError({ Key: 'NameCharset', ProjectType: Request.ProjectType, Name });
        }

        if (Issue === 'DartPackageName')
        {
            throw new GenerationValidationError({ Key: 'NameDart', ProjectType: Request.ProjectType, Name });
        }
    }

    // 실제 실행 전에 필요한 도구가 있는지 확인한다. dry-run은 아무것도 실행하지 않으므로 건너뛴다.
    private async EnsureToolsReady(Context: GenerationContext): Promise<void>
    {
        const Request = Context.Request;

        if (Request.DryRun)
        {
            return;
        }

        // 도구 확인(명령의 확인, 화면의 안내)과 같은 판단을 쓴다. 다르면 확인은 "준비됨"인데 만들기는 "없음"으로 멈춘다.
        // 만들기 직전이므로 도구를 다시 찾는다. 안내를 본 뒤에 사용자가 직접 설치했거나 지웠을 수 있다.
        const Tools = ToolInstallManager.GetInstance();
        const Target = { ProjectType: Request.ProjectType, InitFramework: Request.InitFramework, Git: Request.Git, Addons: Request.Addons };

        await Tools.RefreshTools();

        const Ranges = Tools.DescribeNodeEngineRanges(Target);

        if (Ranges != null)
        {
            Context.Log({ Key: 'NodeRanges', Ranges });
        }

        const Items: MissingToolItem[] = [];
        const ToolIds: ToolId[] = [];

        for (const Result of Tools.JudgeTools(Target))
        {
            if (Result.Judgement.Issue != null)
            {
                Items.push({ Tool: Result.Tool.Name, Issue: Result.Judgement.Issue, GuideUrl: Result.Tool.GuideUrl });
                ToolIds.push(Result.Tool.Id);
            }
        }

        if (Items.length > 0)
        {
            throw new PrerequisiteMissingError(Items, ToolIds);
        }
    }

    private EnsureProjectRoot(Context: GenerationContext): void
    {
        const ProjectRoot = Context.ProjectRoot;
        const Request = Context.Request;

        if (PathExists(ProjectRoot))
        {
            if (Request.UseExistingRoot === false)
            {
                throw new ProjectRootExistsError(`Project folder already exists: ${ProjectRoot}`);
            }

            if (IsDirectory(ProjectRoot) === false)
            {
                throw new GenerationValidationError({ Key: 'RootIsFile', ProjectRoot });
            }

            return;
        }

        if (Request.DryRun)
        {
            return;
        }

        // 프레임워크 도구가 프로젝트 폴더를 직접 만드므로, 그 경우에는 상위 폴더까지만 준비한다.
        EnsureDirectory(Request.InitFramework ? ParentDirectory(ProjectRoot) : ProjectRoot);
    }

    // 만든 결과의 요약. 프로젝트 위치는 위에 한 번 나오므로, 만든 폴더는 그 안에서의 경로로만 적는다.
    private BuildSummary(Context: GenerationContext, Summary: ProjectBuildSummary, WarningCount: number, WarningsFile: string | null): GenerationSummary
    {
        const Request = Context.Request;
        const Relative = (Folders: string[]) => Folders.map((Folder) => RelativePath(Context.ProjectRoot, Folder));
        let WxtUiEntry: string | null = null;
        let InitCommand: string | null = null;

        if (Request.ProjectType === WxtProjectType)
        {
            WxtUiEntry = Request.WxtUiEntry;
        }

        if (Summary.InitCommand != null)
        {
            InitCommand = Summary.InitCommand.join(' ');
        }

        return {
            ProjectType: Request.ProjectType,
            ProjectRoot: Context.ProjectRoot,
            UseExistingRoot: Request.UseExistingRoot,
            WxtUiEntry,
            InitFramework: Request.InitFramework,
            Git: Request.Git,
            DryRun: Request.DryRun,
            Addons: Request.Addons,
            StandardDirectories: Relative(Summary.StandardDirectories),
            ScaffoldDirectories: Relative(Summary.ScaffoldDirectories),
            AddonDirectories: Relative(Summary.Addons.Roots),
            InitCommand,
            AddonSetupCommands: Summary.Addons.SetupCommands.map((Command) => Command.join(' ')),
            VerifyCommands: Summary.VerifyCommands.map((Command) => Command.join(' ')),
            Notes: ProjectTypeDataManager.InfoOf(Context).PostCreateNotes,
            // 만든 프로젝트에서 이어서 작업할 쪽이 규칙 문서로 들어가는 입구. 만들지 않은 실행에서는 읽을 파일이 없다.
            HasAgentsGuide: Request.DryRun === false,
            WarningCount,
            WarningsFile,
        };
    }

    // 실패 유형에 맞는 안내. 사람이 할 일은 받는 쪽이 제 말로 적는다.
    private DescribeFailure(Problem: unknown, ProjectType: string): GenerationMessage
    {
        let Detail = String(Problem);

        if (Problem instanceof Error)
        {
            Detail = Problem.message;
        }

        if (Problem instanceof ProjectRootExistsError)
        {
            return { Key: 'FailedRootExists' };
        }

        if (Problem instanceof GenerationValidationError)
        {
            return { Key: 'FailedValidation', Reason: Problem.Reason };
        }

        if (Problem instanceof PrerequisiteMissingError)
        {
            return { Key: 'FailedPrerequisite', Items: Problem.Items };
        }

        if (Problem instanceof MissingToolError)
        {
            return { Key: 'FailedMissingTool', Detail };
        }

        if (Problem instanceof MissingFileError)
        {
            return { Key: 'FailedMissingFile', Detail };
        }

        if (Problem instanceof CommandFailedError)
        {
            return { Key: 'FailedCommand', ExitCode: Problem.ExitCode, IsFlutter: FlutterProjectTypes.includes(ProjectType) };
        }

        return { Key: 'FailedUnexpected', Detail };
    }
}
