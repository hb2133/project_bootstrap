import { JoinPath, PathExists } from '@/core/infra/FileSystemAdapter';
import type { AddonScaffoldResult } from '@/managers/addon_manager/AddonManagerTypes';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import type { GenerationContext, GenerationRequest } from '@/managers/generation_manager/GenerationManagerTypes';
import {
    DeclarationsPath,
    DescribeTemplateChange,
    ElectronLinterConfig,
    EnsureCsvImport,
    EnsureWebpackAlias,
    FindInstalledDevVersion,
    FormatterConfigName,
    FrontendEntry,
    LinterConfigName,
    MainTs,
    PointRendererEntry,
    SeparatePreloadConfig,
    StarterOnlyFiles,
    TemplateOwnedStarterFiles,
    TemplateRendererEntry,
    UpdateElectronPackage,
    UpdateTsconfig,
    WebpackConfigNames,
    WebpackRulesName,
} from '@/managers/project_builder_manager/builders/ElectronDesktopSupport';
import { ProjectBuilder } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import type { ProjectScaffoldResult } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';
import { ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';

// 데스크톱 앱. Electron Forge의 webpack + TypeScript 템플릿으로 만든다.
export class ElectronDesktop extends ProjectBuilder
{
    public readonly Id = 'electron-desktop';
    // > npx --yes create-electron-app@latest <프로젝트 이름> --template=webpack --typescript
    public readonly InitCommand = ['npx', '--yes', 'create-electron-app@latest', '{project_name}', '--template=webpack', '--typescript'];
    // > npm run lint
    // > npx tsc --noEmit
    public readonly VerifyCommands = [
        ['npm', 'run', 'lint'],
        ['npx', 'tsc', '--noEmit'],
    ];

    // 0. 만들기 전 검사. 기본 동작 그대로.
    public override Validate(Request: GenerationRequest): void
    {
        super.Validate(Request);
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

    // 3. 프레임워크 결과물 정리. Forge가 만든 기본 starter를 app/desktop + app/frontend 구조와 panel-section shell로 바꾸고,
    // 린트를 완료 기준으로 쓸 수 있게 맞춘 뒤 React를 설치하고, webpack loader의 판을 고정한다.
    public override async PostProcess(Context: GenerationContext): Promise<void>
    {
        const Root = Context.ProjectRoot;
        const DryRun = Context.Request.DryRun;
        const TsconfigPath = JoinPath(Root, 'tsconfig.json');
        const Files = ProjectFileManager.GetInstance();

        Context.Log({ Key: 'ElectronStarter' });

        // Forge 설정과 webpack: renderer 시작점, 개발 서버를 끈 preload 설정, "@/" 경로, CSV 가져오기.
        // 템플릿이 바뀌어 하나를 하지 못하면 경고로 남기고 나머지를 한다 (EditFrameworkFile).
        await Files.EditFrameworkFile(Context, { Key: 'ElectronRendererEntry', From: TemplateRendererEntry, To: FrontendEntry }, () =>
            PointRendererEntry(Root, DryRun));
        await Files.EditFrameworkFile(Context, { Key: 'ElectronPreloadConfig' }, () => SeparatePreloadConfig(Root, DryRun));

        for (const Name of WebpackConfigNames)
        {
            await Files.EditFrameworkFile(Context, { Key: 'ElectronWebpackAlias', File: Name }, () => EnsureWebpackAlias(Root, Name, DryRun));
        }

        await Files.EditFrameworkFile(Context, { Key: 'ElectronCsvImport', Rules: WebpackRulesName, Declarations: DeclarationsPath }, () =>
            EnsureCsvImport(Root, DryRun));

        // tsconfig.json: jsx와 "@/*" 경로
        await Files.EditFrameworkFile(Context, { Key: 'ElectronTsconfig' }, () =>
        {
            if (PathExists(TsconfigPath) === false && DryRun === false)
            {
                throw DescribeTemplateChange('No tsconfig.json.');
            }

            try
            {
                Files.UpdateJsonFile(TsconfigPath, UpdateTsconfig, DryRun);
            }
            catch (Problem)
            {
                if (Problem instanceof SyntaxError)
                {
                    throw DescribeTemplateChange(`Could not read ${TsconfigPath} (${Problem.message}).`);
                }

                throw Problem;
            }
        });

        // 템플릿의 예제 파일을 지우고, 템플릿이 만든 시작 파일을 우리 것으로 바꾼다.
        // app/desktop, app/frontend, design의 파일은 템플릿에 없어서 스캐폴드 단계가 이미 만들었다.
        StarterOnlyFiles.forEach((Name) => ProjectFileManager.GetInstance().DeleteFileIfExists(JoinPath(Root, 'src', Name), DryRun));
        ProjectFileManager.GetInstance().WriteProjectFile(JoinPath(Root, 'src', 'main.ts'), MainTs, DryRun);
        TemplateOwnedStarterFiles.forEach((RelativePath) =>
            ScaffoldManager.GetInstance().WriteScaffoldFile(Context, ProjectTypeDataManager.InfoOf(Context).ScaffoldFiles, RelativePath));

        // 린트: 포매터 검사를 빼고, 린트가 문제를 찾으면 통과하지 않게 한다.
        // 화면의 실행 로그는 '오류', '실패'가 든 줄을 빨갛게 보여 준다. 알리는 글에는 그 낱말을 쓰지 않는다.
        Context.Log({ Key: 'ElectronLint' });
        ProjectFileManager.GetInstance().UpdateJsonFile(JoinPath(Root, 'package.json'), (Data) => UpdateElectronPackage(Data, Context.Request.ProjectName), DryRun);
        ProjectFileManager.GetInstance().DeleteFileIfExists(JoinPath(Root, FormatterConfigName), DryRun);

        // 템플릿이 이 린트 도구를 쓸 때만 설정을 바꾼다. 다른 도구로 바뀌어 있으면 템플릿의 것을 그대로 둔다.
        if (PathExists(JoinPath(Root, LinterConfigName)))
        {
            ProjectFileManager.GetInstance().WriteProjectFile(JoinPath(Root, LinterConfigName), ElectronLinterConfig, DryRun);
        }

        // React와 그 타입을 설치한다. 버전을 정해 두지 않고 최신을 넣는다.
        // "@latest"를 붙여야 npm이 이미 깔린 다른 버전을 그대로 쓰지 않는다.
        // > npm install react@latest react-dom@latest
        await this.RunCommand(Context, 'Dependencies', ['npm', 'install', 'react@latest', 'react-dom@latest']);
        // > npm install -D @types/react@latest @types/react-dom@latest
        await this.RunCommand(Context, 'Dependencies', ['npm', 'install', '-D', '@types/react@latest', '@types/react-dom@latest']);

        // webpack loader를 Forge가 만들 때 골라 깐 판으로 package.json에 고정해 적는다.
        // Forge의 webpack 플러그인은 이 loader가 넣는 코드를 고쳐 쓰는데, 맞는 판에서만 된다. package.json에는 범위("^")로 적혀서,
        // 잠금 파일 없이 다시 설치하면 새 판이 들어오고 화면 쪽 묶음에 __dirname이 남아 창이 빈 채로 뜬다. 판의 숫자는 적어 두지 않고 깔린 것을 읽는다.
        let LoaderVersion: string | null;

        if (DryRun)
        {
            // 미리 실행에서는 깔린 것이 없어서 판을 모른다. 하게 될 일만 알린다.
            LoaderVersion = '<installed version>';
        }
        else
        {
            LoaderVersion = FindInstalledDevVersion(Root, '@vercel/webpack-asset-relocator-loader');
        }

        if (LoaderVersion != null)
        {
            Context.Log({ Key: 'ElectronPinVersions' });
            // > npm install -D --save-exact @vercel/webpack-asset-relocator-loader@<깔린 판>
            await this.RunCommand(Context, 'Dependencies', ['npm', 'install', '-D', '--save-exact', `@vercel/webpack-asset-relocator-loader@${LoaderVersion}`]);
        }
    }

    // 4. 추가 기능. 기본 동작 그대로.
    public override async ApplyAddons(Context: GenerationContext): Promise<AddonScaffoldResult>
    {
        return super.ApplyAddons(Context);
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
}
