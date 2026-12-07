import { BootstrapTaskManager, TaskExitSuccess, TaskExitUsage } from '@/managers/bootstrap_task_manager/BootstrapTaskManager';
import type { ToolStatusTaskResult, ToolTaskResult, ToolTaskTarget } from '@/managers/bootstrap_task_manager/BootstrapTaskManagerTypes';
import type { CommandArgSpec, CommandTable } from '@/managers/command/CommandManagerTypes';
import { TaskCommandManager } from '@/managers/command/TaskCommandManager';
import type { ToolReport, ToolStatusReport } from '@/managers/command/tool_command_manager/ToolCommandManagerTypes';

// 확인과 설치가 함께 받는 인자. 무엇이 필요한지는 타입과 설정으로 정해진다.
const ToolArgs: Record<string, CommandArgSpec> = {
    ProjectType: { Kind: 'string', Summary: 'Project type.' },
    Framework: { Kind: 'boolean', Summary: 'Whether to initialize the framework. On when left out.', IsOptional: true },
    Git: { Kind: 'boolean', Summary: 'Whether to create a Git repository. On when left out.', IsOptional: true },
    Addons: { Kind: 'string', Summary: 'Add-ons to include, joined with commas. The packages that add-ons install also require a Node.js version.', IsOptional: true },
};

// 프로젝트를 만드는 데 필요한 도구를 확인하고 설치하는 명령. 화면의 도구 안내와 같은 일을 창 없이 한다. 일은 BootstrapTaskManager가 한다.
// Status와 Reset은 화면의 도구 상태 창과 같은 일을 한다.
export class ToolCommandManager extends TaskCommandManager
{
    public readonly Commands: CommandTable = {
        Check: {
            Summary: 'Checks whether the needed tools are ready. A tool that is not ready is not a failure; IsReady and Tools report it.',
            Args: ToolArgs,
            Run: (Args) => this.Check(Args),
        },
        Install: {
            Summary: 'Installs the needed tools that are missing. Fails if a needed tool is still not ready afterwards. Progress goes to standard error, one line at a time.',
            Args: ToolArgs,
            Run: (Args) => this.Install(Args),
        },
        Status: {
            Summary: 'Shows each tool as it is on this PC: whether its command answers, its version, its location, and whether this app installed it. Changes nothing.',
            Args: {},
            Run: () => this.Status(),
        },
        Reset: {
            Summary: 'Removes one tool that this app installed (its folder and its user PATH entry). Leaves tools installed any other way alone. It changes this PC, so ask the user first.',
            Args: { Tool: { Kind: 'string', Summary: 'Tool to remove: node, git, flutter.' } },
            Run: (Args) => this.Reset(Args),
        },
    };

    public Check(Args: Record<string, unknown>): Promise<ToolReport>
    {
        return this.RunTask(async (Environment, Lines) =>
        {
            const Result = await BootstrapTaskManager.GetInstance().CheckTools(Environment, this.ReadTarget(Args));

            // 확인하지 못한 경우(모르는 타입, 그 타입에 쓸 수 없는 추가 기능)만 실패다.
            if (Result.Items.length === 0 && Result.ExitCode !== TaskExitSuccess)
            {
                this.Fail(Result.ExitCode === TaskExitUsage ? 'Invalid value.' : 'Could not check the tools.', Lines);
            }

            return this.ToReport(Result);
        });
    }

    public Install(Args: Record<string, unknown>): Promise<ToolReport>
    {
        return this.RunTask(async (Environment, Lines) =>
        {
            const Result = await BootstrapTaskManager.GetInstance().InstallTools(Environment, this.ReadTarget(Args));

            if (Result.ExitCode !== TaskExitSuccess)
            {
                this.Fail('Not all needed tools are ready.', Lines);
            }

            return this.ToReport(Result);
        });
    }

    public Status(): Promise<ToolStatusReport>
    {
        return this.RunTask(async (Environment) =>
        {
            const Result = await BootstrapTaskManager.GetInstance().StatusTools(Environment);

            return this.ToStatusReport(Result);
        });
    }

    public Reset(Args: Record<string, unknown>): Promise<ToolStatusReport>
    {
        return this.RunTask(async (Environment, Lines) =>
        {
            const Result = await BootstrapTaskManager.GetInstance().ResetTool(Environment, Args.Tool as string);

            if (Result.ExitCode === TaskExitUsage)
            {
                this.Fail('Invalid value.', Lines);
            }

            // 지우지 못한 까닭을 그대로 담는다. 뒤의 줄(도구마다의 모습)에 밀려 빠지지 않게 한다.
            if (Result.ExitCode !== TaskExitSuccess)
            {
                this.Fail('Could not remove the tool.', Result.Problem == null ? Lines : [Result.Problem]);
            }

            return this.ToStatusReport(Result);
        });
    }

    private ReadTarget(Args: Record<string, unknown>): ToolTaskTarget
    {
        return {
            ProjectType: Args.ProjectType as string,
            InitFramework: Args.Framework !== false,
            Git: Args.Git !== false,
            Addons: this.ReadList(Args.Addons),
        };
    }

    private ToStatusReport(Result: ToolStatusTaskResult): ToolStatusReport
    {
        return {
            Tools: Result.Items.map((Item) => ({
                Id: Item.Id,
                Name: Item.Name,
                Presence: Item.Presence,
                Version: Item.Version,
                Location: Item.Location,
                IsInstalledHere: Item.IsInstalledHere,
            })),
        };
    }

    private ToReport(Result: ToolTaskResult): ToolReport
    {
        return {
            IsReady: Result.Items.every((Item) => Item.Issue == null),
            Tools: Result.Items.map((Item) => ({
                Id: Item.Id,
                Name: Item.Name,
                IsReady: Item.Issue == null,
                Issue: Item.Issue ?? null,
                DownloadUrl: Item.DownloadUrl,
            })),
            InstallCommand: Result.InstallCommand,
        };
    }
}
