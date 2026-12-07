import { JoinPath } from '@/core/infra/FileSystemAdapter';
import type { AddonScaffoldResult } from '@/managers/addon_manager/AddonManagerTypes';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import type { GenerationContext, GenerationRequest } from '@/managers/generation_manager/GenerationManagerTypes';
import { AsRecord, BuildNextReadme, NextTypecheckScript } from '@/managers/project_builder_manager/builders/NodejsFrontSupport';
import { ProjectBuilder } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import type { ProjectScaffoldResult } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';
import { ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';

// 웹 앱. Next.js(App Router)로 만든다.
export class NodejsFront extends ProjectBuilder
{
    public readonly Id = 'nodejs-front';
    // > npx --yes create-next-app@latest <프로젝트 이름> --ts --app --src-dir --eslint --tailwind --no-react-compiler --cache-components --agents-md --empty --use-npm --yes --disable-git
    public readonly InitCommand = [
        'npx', '--yes', 'create-next-app@latest', '{project_name}',
        '--ts', '--app', '--src-dir', '--eslint', '--tailwind', '--no-react-compiler', '--cache-components',
        '--agents-md', '--empty', '--use-npm', '--yes', '--disable-git',
    ];
    // > npm run lint
    // > npm run typecheck
    public readonly VerifyCommands = [
        ['npm', 'run', 'lint'],
        ['npm', 'run', 'typecheck'],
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

    // 3. 프레임워크 결과물 정리. create-next-app의 기본 layout과 page를 AppShell 기준으로 바꾸고, README와 타입 검사 스크립트를 넣는다.
    public override async PostProcess(Context: GenerationContext): Promise<void>
    {
        const DryRun = Context.Request.DryRun;
        const ScaffoldFiles = ProjectTypeDataManager.InfoOf(Context).ScaffoldFiles;

        Context.Log({ Key: 'NextStarter' });

        // create-next-app이 만든 layout과 page만 바꾼다. AppShell은 템플릿에 없는 파일이라 스캐폴드 단계가 이미 만들었다.
        // layout이 AppShell을 올리고, page는 첫 BasePanel이 들어올 자리다.
        ScaffoldManager.GetInstance().WriteScaffoldFile(Context, ScaffoldFiles, 'src/app/layout.tsx');
        ScaffoldManager.GetInstance().WriteScaffoldFile(Context, ScaffoldFiles, 'src/app/page.tsx');
        ProjectFileManager.GetInstance().WriteProjectFile(JoinPath(Context.ProjectRoot, 'README.md'), BuildNextReadme(Context.Request.ProjectName), DryRun);

        Context.Log({ Key: 'NextTypecheckScript' });
        ProjectFileManager.GetInstance().UpdateJsonFile(
            JoinPath(Context.ProjectRoot, 'package.json'),
            (Data) => ({ ...Data, scripts: { ...AsRecord(Data.scripts), typecheck: NextTypecheckScript } }),
            DryRun,
        );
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
