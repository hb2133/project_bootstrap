import { DefaultWxtUiEntry, GitFallbackIdentity } from '@/core/config/RuntimeProfile';
import { JoinPath, ParentDirectory, PathExists } from '@/core/infra/FileSystemAdapter';
import type { BuildStep } from '@/define/MessageTypes';
import { AddonManager } from '@/managers/addon_manager/AddonManager';
import type { AddonScaffoldResult } from '@/managers/addon_manager/AddonManagerTypes';
import { ExternalProcessManager } from '@/managers/external_process_manager/ExternalProcessManager';
import { GenerationValidationError } from '@/managers/generation_manager/GenerationErrors';
import type { GenerationContext, GenerationRequest } from '@/managers/generation_manager/GenerationManagerTypes';
import { GitManager } from '@/managers/git_manager/GitManager';
import { ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';
import { TemplateManager } from '@/managers/template_manager/TemplateManager';

// 시작 파일 단계(2번)에서 만든 폴더. dry-run이면 만들 예정인 폴더다.
export interface ProjectScaffoldResult
{
    // 모든 프로젝트에 만드는 표준 폴더 (AgentWorks, log 등).
    StandardDirectories: string[];
    // 타입의 데이터(scaffold_dirs)에 적힌 폴더.
    ScaffoldDirectories: string[];
}

// 프로젝트 하나를 만드는 단계들. 타입마다 상속하고, 클래스의 이름이 곧 그 타입이다.
// 타입의 클래스를 위에서 아래로 읽으면 그 타입이 무엇을 하는지 다 보이게 쓴다.
// 실행하는 명령은 날것의 배열로 그 자리에 적고(RunCommand), 갈림은 삼항 연산자 없이 if로 적는다.
// 명령마다 바로 위에 "// > "로 시작하는 줄로, 터미널에서 칠 때의 모양(원형)을 적는다. <...>는 실행할 때 정해지는 값이다.
// 만들 폴더와 시작 파일의 목록처럼 길고 명령이 아닌 것은 타입의 데이터(project_types.json)에 둔다.
// 단계의 순서는 ProjectBuilderManager가 쥐고, 여기서는 단계마다 할 일만 정한다.
// 하위 클래스는 모든 단계를 오버라이드하고, 다를 것이 없으면 상위를 부른다.
export abstract class ProjectBuilder
{
    // 타입 이름. 타입의 데이터(project_types.json)의 키, 템플릿 폴더(templates/types/<타입 이름>)의 이름과 같다.
    public abstract readonly Id: string;
    // 프레임워크 공식 생성 도구의 명령. 프로젝트 폴더의 상위 폴더에서 실행한다. {project_name}은 프로젝트 이름으로 바뀐다.
    public abstract readonly InitCommand: string[];
    // 다 만든 뒤, 방금 만든 프로젝트가 자기 검사를 통과하는지 보려고 프로젝트 폴더에서 실행하는 명령.
    // starter나 여기서 넣은 도구가 바뀌어 자기 검사를 통과하지 못하게 됐을 때, 만든 직후에 바로 드러나게 하려는 것이다.
    public abstract readonly VerifyCommands: string[][];

    // 프레임워크 초기화를 새 폴더에 했는지. 그때만 starter를 정리하고(3번) 타입의 검증을 돌린다(7번).
    // 기존 폴더를 재사용하면 starter를 건드리지 않는다. 검증이 쓰는 스크립트는 starter를 정리할 때 넣으므로 검증도 하지 않는다.
    public IsStarterManaged(Context: GenerationContext): boolean
    {
        return Context.Request.InitFramework && Context.Request.UseExistingRoot === false;
    }

    // 0. 만들기 전 검사. 이 타입에서 쓸 수 없는 선택이 요청에 들어 있으면 멈춘다.
    // 기본: 화면(Screen) 선택은 받지 않는다.
    public Validate(Request: GenerationRequest): void
    {
        if (Request.WxtUiEntry !== DefaultWxtUiEntry)
        {
            throw new GenerationValidationError({ Key: 'ScreenOnlyWxt', ProjectType: Request.ProjectType });
        }
    }

    // 1. 프레임워크 초기화. InitCommand를 실행하고, 실행한 명령을 돌려준다.
    // 프레임워크 도구가 프로젝트 폴더를 직접 만드므로 상위 폴더에서 실행한다.
    public async InitFramework(Context: GenerationContext): Promise<string[]>
    {
        const Command = this.InitCommand.map((Part) => Part
            .split('{project_root}').join(Context.ProjectRoot)
            .split('{project_name}').join(Context.Request.ProjectName));

        // > <InitCommand>        (프로젝트 폴더의 상위 폴더에서)
        await this.RunCommand(Context, 'InitFramework', Command, ParentDirectory(Context.ProjectRoot));

        return Command;
    }

    // 2. 표준 폴더와 시작 파일. 타입의 데이터에 적힌 폴더와 파일을 만든다. 이미 있는 파일은 덮어쓰지 않는다.
    public WriteScaffold(Context: GenerationContext): ProjectScaffoldResult
    {
        Context.Log({ Key: 'StandardFolders' });
        const StandardDirectories = ScaffoldManager.GetInstance().CreateStandardDirectories(Context);

        Context.Log({ Key: 'TypeScaffold' });
        const ScaffoldDirectories = ScaffoldManager.GetInstance().CreateTypeScaffold(Context);

        return { StandardDirectories, ScaffoldDirectories };
    }

    // 3. 프레임워크 결과물 정리. 프레임워크 도구가 만든 starter를 규칙 문서의 구조로 바꾼다. 타입마다 다르다.
    // ProjectBuilderManager는 starter를 정리할 때(IsStarterManaged)만 부른다.
    public abstract PostProcess(Context: GenerationContext): Promise<void>;

    // 4. 추가 기능. 고른 애드온의 뼈대를 합치고, 프레임워크를 초기화했으면 의존성 설치와 초기화 명령까지 실행한다.
    // 애드온이 실행하는 명령은 애드온의 데이터(addons.json)에 있다. ProjectBuilderManager는 고른 애드온이 있을 때만 부른다.
    public async ApplyAddons(Context: GenerationContext): Promise<AddonScaffoldResult>
    {
        Context.Log({ Key: 'AddonScaffold', Addons: Context.Request.Addons });

        return AddonManager.GetInstance().ApplyScaffolds(Context);
    }

    // 5. 규칙 문서와 템플릿. 에이전트 문서를 복사하고, 고른 애드온의 매뉴얼을 더하고, .gitignore를 맞춘다.
    public CopyDocuments(Context: GenerationContext): void
    {
        Context.Log({ Key: 'AgentDocuments' });
        TemplateManager.GetInstance().CopyBaseDocuments(Context);

        if (Context.Request.Addons.length > 0)
        {
            Context.Log({ Key: 'AddonManuals', Addons: Context.Request.Addons });
            AddonManager.GetInstance().CopyDocuments(Context);
        }

        Context.Log({ Key: 'Gitignore' });
        GitManager.GetInstance().EnsureGitignoreEntries(Context);
    }

    // 6. Git. 저장소를 만들고 첫 커밋을 남긴다. RepositoryPreexisted는 만들기 전부터 저장소가 있었는지다.
    // ProjectBuilderManager는 Git을 켰을 때만 부른다.
    public async InitRepository(Context: GenerationContext, RepositoryPreexisted: boolean): Promise<void>
    {
        // 시작 전부터 저장소가 있던 프로젝트는 건드리지 않는다.
        if (RepositoryPreexisted)
        {
            return;
        }

        // 프레임워크 도구가 생성 중에 만든 빈 저장소는 이어받아 첫 커밋을 만든다.
        if (PathExists(JoinPath(Context.ProjectRoot, '.git')))
        {
            Context.Log({ Key: 'FrameworkRepository' });
        }
        else
        {
            // > git init
            await this.RunCommand(Context, 'GitInit', ['git', 'init']);
        }

        // Windows의 Git은 줄바꿈이 LF인 파일마다 "CRLF로 바뀔 것"이라는 경고를 한 줄씩 낸다 (파일 수만큼, 수십 줄).
        // 이 실행에서만 그 경고를 끈다. 줄바꿈을 어떻게 다룰지는 바꾸지 않고, 사용자의 Git 설정도 건드리지 않는다.
        // > git -c core.safecrlf=false add .
        await this.RunCommand(Context, 'GitAdd', ['git', '-c', 'core.safecrlf=false', 'add', '.']);

        // 커밋의 작성자는 이 PC의 Git 설정을 그대로 쓴다.
        // 설정이 없는 PC에서는 만들기를 멈추지 않고, 새 프로젝트의 저장소에만 임시 작성자를 넣는다. 이 PC의 설정은 건드리지 않는다.
        if (Context.Request.DryRun === false && (await GitManager.GetInstance().HasIdentity(Context.ProjectRoot)) === false)
        {
            Context.Log({ Key: 'GitFallbackIdentity', Name: GitFallbackIdentity.Name, Email: GitFallbackIdentity.Email });
            // > git config user.name LocalBootStrapSystem
            await this.RunCommand(Context, 'GitIdentity', ['git', 'config', 'user.name', GitFallbackIdentity.Name]);
            // > git config user.email local@bootstrap.invalid
            await this.RunCommand(Context, 'GitIdentity', ['git', 'config', 'user.email', GitFallbackIdentity.Email]);
        }

        // > git commit -m "Initialize project scaffold"
        await this.RunCommand(Context, 'GitCommit', ['git', 'commit', '-m', 'Initialize project scaffold']);
    }

    // 7. 만든 뒤 검증. VerifyCommands를 차례로 끝까지 실행하고, 통과한 명령을 돌려준다. 통과하지 않은 명령은 경고로 남는다 (RunVerifyCommand).
    // starter를 정리하지 않은 프로젝트에서는 실행하지 않는다. 애드온의 검증은 ProjectBuilderManager가 이어서 부른다.
    public async Verify(Context: GenerationContext): Promise<string[][]>
    {
        const Executed: string[][] = [];

        if (this.IsStarterManaged(Context) === false)
        {
            return Executed;
        }

        for (const Command of this.VerifyCommands)
        {
            // > <VerifyCommands의 명령 하나>        (프로젝트 폴더에서)
            Context.Log({ Key: 'VerifyProject', Command: Command.join(' ') });
            if (await ExternalProcessManager.GetInstance().RunVerifyCommand(Context, null, Command))
            {
                Executed.push(Command);
            }
        }

        return Executed;
    }

    // 명령 하나를 실행한다. 무엇을 하는지(Step)와 명령을 알린다. 기본은 프로젝트 폴더에서 실행한다.
    // dry-run이면 알리기만 하고 실행하지 않는다.
    protected async RunCommand(Context: GenerationContext, Step: BuildStep, Command: string[], Cwd: string = Context.ProjectRoot): Promise<void>
    {
        Context.Log({ Key: 'Running', Step, Command: Command.join(' ') });
        await ExternalProcessManager.GetInstance().Run(Context, Command, Cwd);
    }
}
