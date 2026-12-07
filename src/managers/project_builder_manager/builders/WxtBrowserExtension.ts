import { DefaultWxtUiEntry } from '@/core/config/RuntimeProfile';
import { JoinPath, PathExists } from '@/core/infra/FileSystemAdapter';
import { CommandFailedError } from '@/core/infra/ProcessErrors';
import type { AddonScaffoldResult } from '@/managers/addon_manager/AddonManagerTypes';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { ProjectBuilder } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import type { ProjectScaffoldResult } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import {
    AsRecord,
    BuildUiEntryHtml,
    BuildUiEntryMainTsx,
    EnsureSrcDir,
    HasInstalledVersions,
    ListStarterOnlyFiles,
    WxtBackgroundTs,
    WxtEslintConfig,
    WxtLintScript,
} from '@/managers/project_builder_manager/builders/WxtBrowserExtensionSupport';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';

// 브라우저 확장. WXT(React)로 만든다.
export class WxtBrowserExtension extends ProjectBuilder
{
    public readonly Id = 'wxt-browser-extension';
    // > npx --yes wxt@latest init <프로젝트 이름> --template react --pm npm
    public readonly InitCommand = ['npx', '--yes', 'wxt@latest', 'init', '{project_name}', '--template', 'react', '--pm', 'npm'];
    // > npm run lint
    public readonly VerifyCommands = [
        ['npm', 'run', 'lint'],
    ];
    // 린트 도구 다섯의 예비 버전. 최신끼리 서로 맞지 않는 날에만 넣는다. 2026-10-04에 함께 넣어 린트 통과를 확인한 조합이다.
    // 범위가 아니라 버전 하나씩이다. 함께 통과를 확인한 조합이어야 하기 때문이다.
    public readonly VerifiedLintTools = ['@eslint/js@10.0.1', 'eslint@10.12.0', 'eslint-plugin-react-hooks@7.1.1', 'globals@17.13.0', 'typescript-eslint@8.71.0'];

    // 0. 만들기 전 검사. 화면(Screen) 선택을 받는 타입이라, 화면 선택을 막는 상위의 검사를 부르지 않는다.
    // 고를 수 있는 화면인지는 명령(BootstrapTaskManager)과 화면이 요청을 만들 때 본다.
    public override Validate(): void
    {
    }

    // 1. 프레임워크 초기화. 기본 동작 그대로 (InitCommand를 실행).
    public override async InitFramework(Context: GenerationContext): Promise<string[]>
    {
        return super.InitFramework(Context);
    }

    // 2. 표준 폴더와 시작 파일. 기본 동작 그대로.
    public override WriteScaffold(Context: GenerationContext): ProjectScaffoldResult
    {
        return super.WriteScaffold(Context);
    }

    // 3. 프레임워크 결과물 정리. WXT starter를 src 기준 구조로 옮기고, 고른 UI 엔트리를 AppShell을 띄우는 시작점으로 바꾼다.
    // 예제에는 린트가 없어서 ESLint를 넣고, 의존성과 린트 도구를 설치한다.
    public override async PostProcess(Context: GenerationContext): Promise<void>
    {
        const Root = Context.ProjectRoot;
        const DryRun = Context.Request.DryRun;
        const UiEntry = Context.Request.WxtUiEntry;
        const UiEntryDirectory = JoinPath(Root, 'src', 'entrypoints', UiEntry);

        Context.Log({ Key: 'WxtStarter' });

        // 폴더를 src 아래로 옮긴다.
        // src/assets에는 스캐폴드 단계가 데이터 폴더(text_data)를 이미 만들어 두었다. 템플릿의 assets는 그 안으로 합친다.
        ProjectFileManager.GetInstance().MovePathIfExists(JoinPath(Root, 'entrypoints'), JoinPath(Root, 'src', 'entrypoints'), DryRun);
        ProjectFileManager.GetInstance().MoveDirectoryInto(JoinPath(Root, 'assets'), JoinPath(Root, 'src', 'assets'), DryRun);
        await ProjectFileManager.GetInstance().EditFrameworkFile(Context, { Key: 'WxtSrcDir' }, () => EnsureSrcDir(JoinPath(Root, 'wxt.config.ts'), DryRun));

        // 팝업이 아닌 화면을 골랐으면 예제의 팝업 폴더를 그 화면의 폴더로 바꾼다.
        if (UiEntry !== DefaultWxtUiEntry)
        {
            Context.Log({ Key: 'WxtUiEntrySwitch', UiEntry });
            ProjectFileManager.GetInstance().MovePathIfExists(JoinPath(Root, 'src', 'entrypoints', 'popup'), UiEntryDirectory, DryRun);
        }

        // 예제 화면(카운터)을 치우고 AppShell을 띄우는 시작점으로 바꾼다. HTML도 이 화면에 맞게 다시 쓴다.
        // 폴더 이름만 바꾸면 사이드 패널이나 새 탭의 제목이 "Default Popup Title"로 남는다.
        Context.Log({ Key: 'WxtUiEntryTidy', UiEntry });
        ProjectFileManager.GetInstance().WriteProjectFile(JoinPath(UiEntryDirectory, 'index.html'), BuildUiEntryHtml(Context.Request.ProjectName, UiEntry), DryRun);
        ProjectFileManager.GetInstance().WriteProjectFile(
            JoinPath(UiEntryDirectory, 'main.tsx'),
            BuildUiEntryMainTsx(PathExists(JoinPath(UiEntryDirectory, 'style.css'))),
            DryRun,
        );
        ListStarterOnlyFiles(Root, UiEntry).forEach((FilePath) => ProjectFileManager.GetInstance().DeleteFileIfExists(FilePath, DryRun));

        Context.Log({ Key: 'WxtBackground' });
        ProjectFileManager.GetInstance().WriteProjectFile(JoinPath(Root, 'src', 'entrypoints', 'background.ts'), WxtBackgroundTs, DryRun);

        // WXT 예제에는 린트가 없다. 규칙 문서의 완료 기준(npm run lint)을 쓸 수 있게 ESLint 설정과 lint 스크립트를 넣는다.
        Context.Log({ Key: 'WxtEslint' });
        ProjectFileManager.GetInstance().WriteProjectFile(JoinPath(Root, 'eslint.config.mjs'), WxtEslintConfig, DryRun);
        ProjectFileManager.GetInstance().UpdateJsonFile(
            JoinPath(Root, 'package.json'),
            (Data) => ({
                ...Data,
                name: Context.Request.ProjectName,
                scripts: { ...AsRecord(Data.scripts), lint: WxtLintScript },
            }),
            DryRun,
        );

        // > npm install
        await this.RunCommand(Context, 'WxtDependencies', ['npm', 'install']);

        // 린트 도구 다섯을 최신으로 넣는다. 버전을 정해 두지 않아서, 이 도구를 고치지 않아도 새 프로젝트가 최신을 받는다.
        // "@latest"를 붙여야 한다. 이름만 적으면 npm이 WXT가 끌고 온 예전 ESLint를 그대로 쓰려다 설치가 충돌한다.
        Context.Log({ Key: 'WxtLintLatest' });

        try
        {
            // > npm install -D @eslint/js@latest eslint@latest eslint-plugin-react-hooks@latest globals@latest typescript-eslint@latest
            await this.RunCommand(Context, 'Dependencies', ['npm', 'install', '-D', '@eslint/js@latest', 'eslint@latest', 'eslint-plugin-react-hooks@latest', 'globals@latest', 'typescript-eslint@latest']);
        }
        catch (Problem)
        {
            // 명령의 실패가 아닌 것(취소 등)은 그대로 올린다.
            if ((Problem instanceof CommandFailedError) === false)
            {
                throw Problem;
            }

            // 최신끼리 서로 맞지 않는 날이다. 예비 버전으로 넣는다.
            Context.Log({ Key: 'WxtLintFallback' });
            // > npm install -D <VerifiedLintTools>
            await this.RunCommand(Context, 'Dependencies', ['npm', 'install', '-D', ...this.VerifiedLintTools]);
        }

        await this.CheckLintTools(Context);
    }

    // 4. 추가 기능. 기본 동작에 더해, 애드온의 코드가 들어간 뒤 커밋하기 전에 최신 린트 도구가 맞는지 한 번 더 본다.
    // 애드온의 코드에서만 걸리는 경우에도 예비 버전으로 되돌릴 기회를 준다. 린트 도구는 starter를 정리할 때 넣으므로 그때만 본다.
    public override async ApplyAddons(Context: GenerationContext): Promise<AddonScaffoldResult>
    {
        const Result = await super.ApplyAddons(Context);

        if (this.IsStarterManaged(Context))
        {
            await this.CheckLintTools(Context);
        }

        return Result;
    }

    // 5. 규칙 문서와 템플릿. 기본 동작 그대로.
    public override CopyDocuments(Context: GenerationContext): void
    {
        super.CopyDocuments(Context);
    }

    // 6. Git. 기본 동작 그대로 (git init, git add, git commit).
    public override async InitRepository(Context: GenerationContext, RepositoryPreexisted: boolean): Promise<void>
    {
        await super.InitRepository(Context, RepositoryPreexisted);
    }

    // 7. 만든 뒤 검증. 기본 동작 그대로 (VerifyCommands를 실행).
    public override async Verify(Context: GenerationContext): Promise<string[][]>
    {
        return super.Verify(Context);
    }

    // 3번과 4번이 함께 쓴다. 넣은 린트 도구로 지금의 프로젝트가 린트를 통과하는지 보고, 통과하지 못하면 예비 버전으로 되돌린다.
    // 둘 다 Git 커밋보다 앞이라 첫 커밋에는 통과한 쪽이 들어간다.
    private async CheckLintTools(Context: GenerationContext): Promise<void>
    {
        // 미리 실행에서는 설치한 것이 없다.
        if (Context.Request.DryRun)
        {
            return;
        }

        // 이미 예비 버전이면 되돌릴 곳이 없으므로 보지 않는다. 그때의 실패는 맨 끝의 검증 단계가 알린다.
        if (HasInstalledVersions(Context.ProjectRoot, this.VerifiedLintTools))
        {
            return;
        }

        try
        {
            // > npm run lint
            await this.RunCommand(Context, 'LatestLintCheck', ['npm', 'run', 'lint']);
        }
        catch (Problem)
        {
            if ((Problem instanceof CommandFailedError) === false)
            {
                throw Problem;
            }

            Context.Log({ Key: 'WxtLintRevert' });

            try
            {
                // > npm install -D <VerifiedLintTools>
                await this.RunCommand(Context, 'Dependencies', ['npm', 'install', '-D', ...this.VerifiedLintTools]);
            }
            catch (InstallError)
            {
                if ((InstallError instanceof CommandFailedError) === false)
                {
                    throw InstallError;
                }

                // 되돌리지 못해도 프로젝트는 끝까지 만든다. 린트가 통과하지 않는다는 것은 맨 끝의 검증 단계가 알린다.
                Context.Log({ Key: 'WxtLintRevertFailed' });
            }
        }
    }
}
