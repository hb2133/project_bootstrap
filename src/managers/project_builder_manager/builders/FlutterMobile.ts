import { EditText, JoinPath } from '@/core/infra/FileSystemAdapter';
import type { AddonScaffoldResult } from '@/managers/addon_manager/AddonManagerTypes';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import type { GenerationContext, GenerationRequest } from '@/managers/generation_manager/GenerationManagerTypes';
import {
    BuildWidgetTest,
    FlutterDataAssetFolders,
    FlutterNamingLints,
    PreparePubspec,
    PubspecName,
    UpdateAnalysisOptions,
} from '@/managers/project_builder_manager/builders/FlutterSupport';
import { ProjectBuilder } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import type { ProjectScaffoldResult } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import { ProjectFileManager } from '@/managers/project_file_manager/ProjectFileManager';
import { ScaffoldManager } from '@/managers/scaffold_manager/ScaffoldManager';

// Flutter 모바일 앱. Android와 iOS를 대상으로 만든다.
// 기기나 에뮬레이터에서 실행하는 데 필요한 것은 만든 뒤의 요약에 안내한다 (타입의 데이터의 post_create_notes).
export class FlutterMobile extends ProjectBuilder
{
    public readonly Id = 'flutter-mobile';
    // > flutter create <프로젝트 이름> --platforms=android,ios
    public readonly InitCommand = ['flutter', 'create', '{project_name}', '--platforms=android,ios'];
    // > dart analyze --fatal-infos
    // > flutter test
    public readonly VerifyCommands = [
        ['dart', 'analyze', '--fatal-infos'],
        ['flutter', 'test'],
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

    // 3. 프레임워크 결과물 정리. 기본 main과 widget_test를 AppShell 기준으로 바꾸고, pubspec과 분석 설정을 맞춘다.
    // Flutter 데스크톱과 같은 흐름이다. 명령은 실행하지 않고 파일만 고친다.
    public override async PostProcess(Context: GenerationContext): Promise<void>
    {
        const Root = Context.ProjectRoot;
        const DryRun = Context.Request.DryRun;
        const Files = ProjectFileManager.GetInstance();

        Context.Log({ Key: 'FlutterStarter' });

        // pubspec.yaml: 데이터 폴더를 asset으로 등록한다.
        // 템플릿의 모양이 맞지 않으면 그 파일은 바꾸지 않고 경고로 남긴 뒤 다음 일을 한다 (EditFrameworkFile).
        await Files.EditFrameworkFile(Context, { Key: 'FlutterPubspec', Folders: FlutterDataAssetFolders }, () =>
        {
            const UpdatedPubspec = PreparePubspec(Root, DryRun);

            if (UpdatedPubspec != null && DryRun === false)
            {
                EditText(JoinPath(Root, PubspecName), () => UpdatedPubspec);
                Context.Log({ Key: 'FlutterPubspec', Folders: FlutterDataAssetFolders });
            }
        });

        // analysis_options.yaml: 규칙 문서의 이름 규칙(PascalCase)과 맞지 않는 린트 두 가지를 끈다.
        await Files.EditFrameworkFile(Context, { Key: 'FlutterLints', Lints: FlutterNamingLints }, () =>
        {
            UpdateAnalysisOptions(Root, DryRun);
            Context.Log({ Key: 'FlutterLints', Lints: FlutterNamingLints });
        });

        // flutter create가 만든 main과 widget_test만 바꾼다. AppShell은 템플릿에 없는 파일이라 스캐폴드 단계가 이미 만들었다.
        ScaffoldManager.GetInstance().WriteScaffoldFile(Context, ProjectTypeDataManager.InfoOf(Context).ScaffoldFiles, 'lib/main.dart');
        ProjectFileManager.GetInstance().WriteProjectFile(JoinPath(Root, 'test', 'widget_test.dart'), BuildWidgetTest(Context.Request.ProjectName), DryRun);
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
