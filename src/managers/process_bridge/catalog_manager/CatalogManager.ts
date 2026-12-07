import { EngineProfile } from '@/core/config/RuntimeProfile';
import { ResolveDefaultTargetPath, ResolveEngineRoot } from '@/core/infra/DesktopApp';
import { IsDirectory, JoinRelative } from '@/core/infra/FileSystemAdapter';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { GenerationValidationError } from '@/managers/generation_manager/GenerationErrors';
import { ManagerType } from '@/managers/ManagerTypes';
import type { EngineCatalog } from '@/managers/process_bridge/catalog_manager/CatalogManagerTypes';
import { ProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeManager';
import { ProjectBuilderManager } from '@/managers/project_builder_manager/ProjectBuilderManager';

// 타입 데이터와 애드온 데이터를 함께 봐야 답할 수 있는 것을 맡는다.
// 화면이 쓰는 목록을 짜고, 요청한 타입과 애드온이 유효한지 검증하고, 그 조합으로 설치될 패키지를 알려 준다.
export class CatalogManager extends ProcessBridgeManager
{
    public readonly Type = ManagerType.Rule;
    public readonly Exposed = ['Load'] as const;

    // 화면이 부른다. 이 앱이 놓인 자리의 템플릿으로 목록을 짠다.
    public Load(): EngineCatalog
    {
        return this.BuildCatalog(ResolveEngineRoot(), ResolveDefaultTargetPath());
    }

    // 생성에 쓰는 템플릿이 그 폴더에 있는지. 타입과 애드온의 데이터는 코드와 함께 묶여 있어서 폴더와 무관하다.
    // 실행 파일만 따로 옮긴 경우처럼 템플릿이 없으면 아무것도 만들 수 없다.
    public IsEngineFound(EngineRoot: string): boolean
    {
        return IsDirectory(JoinRelative(EngineRoot, EngineProfile.TypeTemplatesPath));
    }

    // 화면이 쓰는 목록. 템플릿을 찾지 못하면 엔진을 찾지 못한 것으로 알린다.
    public BuildCatalog(EngineRoot: string, DefaultTargetPath: string): EngineCatalog
    {
        const Catalog: EngineCatalog = {
            EngineRoot,
            IsEngineFound: false,
            ProjectTypes: [],
            VerifyCommandsByType: {},
            Addons: [],
            DefaultTargetPath,
        };

        if (this.IsEngineFound(EngineRoot) === false)
        {
            return Catalog;
        }

        Catalog.IsEngineFound = true;
        Catalog.ProjectTypes = ProjectTypeDataManager.GetInstance().Keys;
        // 검증 명령은 그 타입을 만드는 클래스에 있다.
        Catalog.VerifyCommandsByType = Object.fromEntries(ProjectBuilderManager.GetInstance().ListBuilders()
            .filter((Builder) => Builder.VerifyCommands.length > 0)
            .map((Builder) => [Builder.Id, Builder.VerifyCommands.map((Command) => Command.join(' '))]));
        Catalog.Addons = AddonDataManager.GetInstance().Infos.map((Info) => ({
            Id: Info.Key,
            Label: Info.Label,
            ProjectTypes: Info.ProjectTypes,
            VerifyProjectTypes: Info.ProjectTypes
                .filter((ProjectType) => (Info.FindProfile(ProjectType)?.verify_commands ?? []).length > 0),
        }));

        return Catalog;
    }

    public IsSupportedProjectType(ProjectType: string): boolean
    {
        return ProjectTypeDataManager.GetInstance().Has(ProjectType);
    }

    // 앞뒤 공백을 지우고 빈 값과 중복을 뺀다. 입력 순서는 유지한다.
    public NormalizeAddons(Addons: string[]): string[]
    {
        return Array.from(new Set(Addons.map((Addon) => Addon.trim()).filter((Addon) => Addon !== '')));
    }

    public ValidateAddons(ProjectType: string, PickedAddons: string[]): void
    {
        const Addons = AddonDataManager.GetInstance();

        PickedAddons.forEach((Addon) =>
        {
            const Info = Addons.FindInfo(Addon);

            if (Info == null)
            {
                throw new GenerationValidationError({ Key: 'AddonUnknown', Addon, Supported: [...Addons.Keys].sort() });
            }

            if (Info.FindProfile(ProjectType) == null)
            {
                throw new GenerationValidationError({ Key: 'AddonIncompatible', Addon, ProjectType, Compatible: [...Info.ProjectTypes].sort() });
            }
        });
    }

    // 이 설정으로 만들 때 설치되는 주요 패키지. 타입의 것과 고른 애드온의 것을 합친다.
    // 데이터에 없는 타입이나 애드온은 건너뛴다.
    public ListNodeRequirementPackages(ProjectType: string, PickedAddons: string[]): string[]
    {
        const Addons = AddonDataManager.GetInstance();
        const Packages = [...(ProjectTypeDataManager.GetInstance().FindInfo(ProjectType)?.NodeRequirementPackages ?? [])];

        PickedAddons.forEach((Addon) =>
        {
            const Profile = Addons.FindInfo(Addon)?.FindProfile(ProjectType);

            Packages.push(...(Profile?.package_dependencies ?? []), ...(Profile?.node_requirement_packages ?? []));
        });

        return Array.from(new Set(Packages));
    }

    // 그 타입에 대해 조사해 둔 가장 낮은 Node.js 버전. 없으면 null.
    public FindNodeMinimum(ProjectType: string): string | null
    {
        return ProjectTypeDataManager.GetInstance().FindInfo(ProjectType)?.NodeMinimum ?? null;
    }
}
