import { JoinPath, PathExists } from '@/core/infra/FileSystemAdapter';
import { AddonManager } from '@/managers/addon_manager/AddonManager';
import type { GenerationContext, GenerationRequest, GenerationStepId, RunReporter } from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { ElectronDesktop } from '@/managers/project_builder_manager/builders/ElectronDesktop';
import { FlutterDesktop } from '@/managers/project_builder_manager/builders/FlutterDesktop';
import { FlutterMobile } from '@/managers/project_builder_manager/builders/FlutterMobile';
import { NodejsFront } from '@/managers/project_builder_manager/builders/NodejsFront';
import type { ProjectBuilder } from '@/managers/project_builder_manager/builders/ProjectBuilder';
import { WxtBrowserExtension } from '@/managers/project_builder_manager/builders/WxtBrowserExtension';
import type { ProjectBuildSummary } from '@/managers/project_builder_manager/ProjectBuilderManagerTypes';

// 프로젝트 타입마다 그 타입을 만드는 클래스(builders 폴더)를 하나씩 들고 있다.
// 타입을 받으면 그 타입의 클래스를 골라, 단계를 정해진 순서로 부른다. 한 단계에서 무엇을 하는지는 그 타입의 클래스가 안다.
// 단계마다 앞 단계의 결과 위에서 일하므로 순서를 바꾸지 않는다. 어느 단계를 부를지는 요청의 선택(프레임워크 초기화, 애드온, Git)으로 정한다.
export class ProjectBuilderManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    private readonly Addons = AddonManager.GetInstance();

    // 타입마다 하나. 키는 타입 이름이다. 값은 모두 상위 클래스(ProjectBuilder)로 다룬다.
    private readonly Builders = new Map<string, ProjectBuilder>();

    // 타입을 늘릴 때는 그 타입의 클래스를 만들고 여기에 한 줄을 더한다.
    // 타입의 데이터(project_types.json)와 템플릿 폴더(templates/types/<타입 이름>)에도 같은 이름으로 더해야 한다.
    public constructor()
    {
        super();

        this.Register(new NodejsFront());
        this.Register(new WxtBrowserExtension());
        this.Register(new ElectronDesktop());
        this.Register(new FlutterDesktop());
        this.Register(new FlutterMobile());
    }

    // 0. 만들기 전 검사. 아무것도 만들거나 실행하기 전에, 그 타입에서 쓸 수 없는 선택이 요청에 있으면 멈춘다.
    public Validate(ProjectType: string, Request: GenerationRequest): void
    {
        const Builder = this.FindBuilder(ProjectType);

        Builder.Validate(Request);
    }

    // 1~7. 그 타입의 프로젝트를 만든다. 단계의 시작과 끝을 Reporter에 알리고, 단계들이 한 일을 돌려준다.
    // 필요한 도구가 준비됐는지와 프로젝트 폴더를 놓을 자리는 부르는 쪽(GenerationManager)이 먼저 확인한다.
    // 7번 검증이 통과하지 않아도 프로젝트는 이미 다 만들어진 상태라, 멈추지 않는다. 통과하지 않은 명령은 경고로 남는다.
    public async Build(ProjectType: string, Context: GenerationContext, Reporter: RunReporter): Promise<ProjectBuildSummary>
    {
        const Builder = this.FindBuilder(ProjectType);
        const Request = Context.Request;
        const Summary: ProjectBuildSummary = {
            StandardDirectories: [],
            ScaffoldDirectories: [],
            Addons: { Roots: [], SetupCommands: [] },
            InitCommand: null,
            VerifyCommands: [],
        };
        const RunStep = async (StepId: GenerationStepId, Work: () => Promise<void>) =>
        {
            Context.Runner.ThrowIfCancelled();
            Reporter.StepStarted(StepId);
            await Work();
            Reporter.StepFinished(StepId);
        };

        // 시작 전부터 있던 저장소인지, 프레임워크 도구가 만든 저장소인지 구분하기 위해 미리 확인한다.
        const RepositoryPreexisted = PathExists(JoinPath(Context.ProjectRoot, '.git'));

        // 1. 프레임워크 초기화
        if (Request.InitFramework)
        {
            await RunStep('Framework', async () =>
            {
                Summary.InitCommand = await Builder.InitFramework(Context);
            });
        }

        // 2. 표준 폴더와 시작 파일, 3. 프레임워크 결과물 정리 (프레임워크를 새 폴더에 초기화했을 때만)
        await RunStep('Scaffold', async () =>
        {
            const Scaffold = Builder.WriteScaffold(Context);

            Summary.StandardDirectories = Scaffold.StandardDirectories;
            Summary.ScaffoldDirectories = Scaffold.ScaffoldDirectories;

            if (Builder.IsStarterManaged(Context))
            {
                await Builder.PostProcess(Context);
            }
        });

        // 4. 추가 기능
        if (Request.Addons.length > 0)
        {
            await RunStep('Addons', async () =>
            {
                Summary.Addons = await Builder.ApplyAddons(Context);
            });
        }

        // 5. 규칙 문서와 템플릿
        await RunStep('Documents', async () =>
        {
            Builder.CopyDocuments(Context);
        });

        // 6. Git
        if (Request.Git)
        {
            await RunStep('Git', async () =>
            {
                await Builder.InitRepository(Context, RepositoryPreexisted);
            });
        }

        // 7. 만든 뒤 검증. 맨 마지막에 방금 만든 프로젝트를 확인한다. 타입 자체의 검증을 먼저, 애드온의 검증을 그 다음에 실행한다.
        // 검증이 통과하지 않아도 프로젝트는 다 만들어졌다. 명령마다 끝까지 돌리고, 통과하지 않은 것은 경고로 남는다(만든 프로젝트의 에이전트가 처리한다).
        const HasTypeVerification = Builder.IsStarterManaged(Context) && Builder.VerifyCommands.length > 0;

        if (HasTypeVerification || this.Addons.HasVerification(Context))
        {
            Context.Runner.ThrowIfCancelled();
            Reporter.StepStarted('Verify');

            Summary.VerifyCommands.push(...await Builder.Verify(Context));
            Summary.VerifyCommands.push(...await this.Addons.RunVerification(Context));
            Reporter.StepFinished('Verify');
        }

        Context.Runner.ThrowIfCancelled();

        return Summary;
    }

    // 그 타입을 만드는 클래스. 없는 타입이면 멈춘다. 타입이 있는지는 먼저 확인한다 (CatalogManager.IsSupportedProjectType).
    public FindBuilder(ProjectType: string): ProjectBuilder
    {
        const Builder = this.Builders.get(ProjectType);

        if (Builder == null)
        {
            throw new Error(`No builder class for this type: ${ProjectType}`);
        }

        return Builder;
    }

    // 등록한 순서다. 화면의 목록(CatalogManager)이 타입마다의 검증 명령을 읽는 데 쓴다.
    public ListBuilders(): ProjectBuilder[]
    {
        return Array.from(this.Builders.values());
    }

    private Register(Builder: ProjectBuilder): void
    {
        this.Builders.set(Builder.Id, Builder);
    }
}
