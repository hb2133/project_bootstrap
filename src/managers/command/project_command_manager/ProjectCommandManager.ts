import { DefaultWxtUiEntry } from '@/core/config/RuntimeProfile';
import { BootstrapTaskManager, TaskExitSuccess, WxtUiEntryChoices } from '@/managers/bootstrap_task_manager/BootstrapTaskManager';
import type { ProjectTaskOptions, TypeListing } from '@/managers/bootstrap_task_manager/BootstrapTaskManagerTypes';
import type { CommandArgSpec, CommandTable } from '@/managers/command/CommandManagerTypes';
import type { ProjectCreated } from '@/managers/command/project_command_manager/ProjectCommandManagerTypes';
import { TaskCommandManager } from '@/managers/command/TaskCommandManager';

// 만들기와 미리 보기가 함께 받는 인자. 프레임워크 초기화와 Git은 적지 않으면 켜져 있다.
// 타입의 인자 이름은 ProjectType이다. Type으로 지으면 "--Type=값"을 Electron이 자기 실행 옵션으로 읽는다.
const ProjectArgs: Record<string, CommandArgSpec> = {
    ProjectType: { Kind: 'string', Summary: 'Project type. Project.Types gives the list.' },
    Name: { Kind: 'string', Summary: 'Project name. A folder with this name is created.' },
    Path: { Kind: 'string', Summary: 'Where to create it. Write an absolute path.' },
    Framework: { Kind: 'boolean', Summary: 'Whether to initialize the framework. On when left out.', IsOptional: true },
    Git: { Kind: 'boolean', Summary: 'Whether to create a Git repository. On when left out.', IsOptional: true },
    Reuse: { Kind: 'boolean', Summary: 'Whether to add into an existing folder with the same name. When left out, an existing folder is a failure.', IsOptional: true },
    Screen: { Kind: 'string', Summary: `Default screen of a browser extension: ${WxtUiEntryChoices.join(', ')}. ${DefaultWxtUiEntry} when left out.`, IsOptional: true },
    Addons: { Kind: 'string', Summary: 'Add-ons, joined with commas (supabase,cloudflare-workers).', IsOptional: true },
};

// 프로젝트를 만드는 명령. 화면의 "프로젝트 만들기"와 같은 일을 창 없이 한다. 일은 BootstrapTaskManager가 한다.
export class ProjectCommandManager extends TaskCommandManager
{
    public readonly Commands: CommandTable = {
        Create: {
            Summary: 'Creates the project. Progress goes to standard error, one line at a time.',
            Args: ProjectArgs,
            Run: (Args) => this.Create(Args, false),
        },
        Preview: {
            Summary: 'Shows the steps without creating anything. Progress goes to standard error, one line at a time.',
            Args: ProjectArgs,
            Run: (Args) => this.Create(Args, true),
        },
        Types: {
            Summary: 'Lists the project types and the add-ons each type can take.',
            Args: {},
            Run: () => this.Types(),
        },
    };

    public Create(Args: Record<string, unknown>, IsPreview: boolean): Promise<ProjectCreated>
    {
        const Tasks = BootstrapTaskManager.GetInstance();
        const TargetPath = Args.Path as string;

        // 떠 있는 앱으로 넘어간 명령은 그 앱의 프로세스에서 실행된다. 그래서 어디서 실행해도 같은 뜻인 절대 경로만 받는다.
        if (Tasks.IsAbsoluteTarget(TargetPath) === false)
        {
            throw new Error(`Path must be an absolute path: ${TargetPath}`);
        }

        const Options: ProjectTaskOptions = {
            ProjectType: Args.ProjectType as string,
            ProjectName: Args.Name as string,
            TargetPath,
            InitFramework: Args.Framework !== false,
            Git: Args.Git !== false,
            UseExistingRoot: Args.Reuse === true,
            WxtUiEntry: typeof Args.Screen === 'string' ? Args.Screen : DefaultWxtUiEntry,
            Addons: this.ReadList(Args.Addons),
        };

        return this.RunTask(async (Environment, Lines) =>
        {
            const Result = await Tasks.CreateProject(Environment, Options, IsPreview);

            if (Result.ExitCode !== TaskExitSuccess)
            {
                this.Fail(IsPreview ? 'The preview failed.' : 'Could not create the project.', Lines);
            }

            return { ProjectRoot: Result.ProjectRoot, IsPreview, Warnings: Result.Warnings, WarningsFile: Result.WarningsFile };
        });
    }

    public Types(): Promise<TypeListing>
    {
        return this.RunTask((Environment, Lines) =>
            BootstrapTaskManager.GetInstance().ListTypes(Environment) ?? this.Fail('Could not build the list.', Lines));
    }
}
