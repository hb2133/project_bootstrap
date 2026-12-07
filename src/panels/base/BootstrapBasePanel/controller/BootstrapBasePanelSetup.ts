import { EngineProfile } from '@/core/config/RuntimeProfile';
import { Strings } from '@/core/localization/Strings';
import type { EngineAddon } from '@/managers/process_bridge/catalog_manager/CatalogManagerTypes';
import type { BootstrapRequest } from '@/managers/process_bridge/generation_run_manager/GenerationRunManagerTypes';
import type { ProjectNameIssue } from '@/managers/project_name_rule_manager/ProjectNameRuleManagerTypes';
import type {
    AddonView,
    FieldHintView,
    ProjectTypeOption,
    SectionLabelSet,
    SegmentView,
    TypeTileView,
    WxtEntryOption,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelState } from '@/panels/base/BootstrapBasePanel/controller/state/BootstrapBasePanelState';

// 메인 Controller의 보조 파일: 설정.
// 설정 화면에서 고른 값으로 하는 계산을 맡는다. 고를 수 있는 타입과 확장 화면, 이름 검사, 만들 폴더,
// 실행을 막을지, 고른 추가 기능, 같은 설정의 명령과 실행 요청, 이름과 위치 칸의 안내를 여기서 만든다.

// 화면에 보여줄 타입 목록. Id는 생성 엔진의 project_type과 같다.
export const ProjectTypeOptions: ProjectTypeOption[] = [
    { Id: 'nodejs-front', Label: Strings.Types.WebApp, Tech: 'Next.js', IconId: 'Web', SourceRoot: 'src', InitTool: 'create-next-app' },
    { Id: 'wxt-browser-extension', Label: Strings.Types.BrowserExtension, Tech: 'WXT · React', IconId: 'Extension', SourceRoot: 'src', InitTool: 'wxt init' },
    { Id: 'electron-desktop', Label: Strings.Types.DesktopApp, Tech: 'Electron', IconId: 'Monitor', SourceRoot: 'src', InitTool: 'create-electron-app' },
    { Id: 'flutter-desktop', Label: Strings.Types.DesktopApp, Tech: 'Flutter', IconId: 'Laptop', SourceRoot: 'lib', InitTool: 'flutter create' },
    { Id: 'flutter-mobile', Label: Strings.Types.MobileApp, Tech: 'Flutter', IconId: 'Phone', SourceRoot: 'lib', InitTool: 'flutter create' },
];

export const WxtProjectTypeId = 'wxt-browser-extension';

export const WxtEntryOptions: WxtEntryOption[] = [
    { Id: 'popup', Label: Strings.WxtEntries.Popup },
    { Id: 'sidepanel', Label: Strings.WxtEntries.SidePanel },
    { Id: 'options', Label: Strings.WxtEntries.Options },
    { Id: 'newtab', Label: Strings.WxtEntries.NewTab },
];

// Section에 내려주는 고정 글자. 문자열 파일은 여기서 읽는다.
export const SectionLabels: SectionLabelSet = {
    TypePicker: {
        Heading: Strings.Setup.Heading,
        Question: Strings.Setup.Question,
        TypeGroupLabel: Strings.Setup.TypeGroupLabel,
    },
    ProjectFields: {
        NameLabel: Strings.Setup.NameLabel,
        NamePlaceholder: Strings.Setup.NamePlaceholder,
        LocationLabel: Strings.Setup.LocationLabel,
        ChangeLocation: Strings.Setup.ChangeLocation,
        ScreenLabel: Strings.Setup.ScreenLabel,
        ScreenGroupLabel: Strings.Setup.ScreenGroupLabel,
        Hint: {
            FolderExistsBefore: Strings.Hints.FolderExistsBefore,
            FolderExistsAction: Strings.Hints.FolderExistsAction,
            FolderExistsAfter: Strings.Hints.FolderExistsAfter,
            ReusingBefore: Strings.Hints.ReusingBefore,
            ReusingAfter: Strings.Hints.ReusingAfter,
            ReusingAction: Strings.Hints.ReusingAction,
        },
    },
    Options: {
        SettingsLabel: Strings.Setup.SettingsLabel,
        InitFramework: Strings.Setup.InitFramework,
        Git: Strings.Setup.Git,
        AddonsLabel: Strings.Setup.AddonsLabel,
    },
    RunLog: {
        LogLabel: Strings.Run.LogLabel,
    },
    ToolNotice: {
        Recheck: Strings.Tools.Recheck,
    },
    ActionDock: {
        ToolStatus: Strings.Dock.ToolStatus,
        Command: Strings.Dock.Command,
        CommandTitle: Strings.Dock.CommandTitle,
        Copy: Strings.Dock.Copy,
        DryRun: Strings.Dock.DryRun,
        DryRunTooltip: Strings.Dock.DryRunTooltip,
        Create: Strings.Dock.Create,
        Cancel: Strings.Dock.Cancel,
        NewProject: Strings.Dock.NewProject,
        OpenFolder: Strings.Dock.OpenFolder,
        BackToSetup: Strings.Dock.BackToSetup,
        Retry: Strings.Dock.Retry,
    },
};

const NameIssueHints: Record<ProjectNameIssue, string> = {
    NpmUppercase: Strings.Hints.NpmUppercase,
    NpmCharset: Strings.Hints.NpmCharset,
    DartPackageName: Strings.Hints.DartPackageName,
};
const InvalidFolderNamePattern = /[\\/:*?"<>|]/;

function JoinPath(BasePath: string, Name: string): string
{
    const Separator = BasePath.includes('\\') || /^[A-Za-z]:/.test(BasePath) ? '\\' : '/';

    return BasePath.replace(/[\\/]+$/, '') + Separator + Name;
}

function QuoteIfNeeded(Value: string): string
{
    return /\s/.test(Value) ? `"${Value}"` : Value;
}

export function SelectTypeOption(State: BootstrapBasePanelState): ProjectTypeOption | null
{
    return ProjectTypeOptions.find((Option) => Option.Id === State.TypePickerSection.Type.Selected) ?? null;
}

// 이름의 문제. 타입별 규칙은 이름 확인(CheckNameAction)이 Manager로 확인해서 기록해 둔 결과를 쓴다.
// 기록한 결과가 지금 이름과 타입의 것이 아니면(아직 확인하지 않았으면) 쓰지 않는다. 폴더 이름에 쓸 수 없는 글자는 여기서 바로 본다.
export function SelectNameError(State: BootstrapBasePanelState): string | null
{
    const Name = State.ProjectFieldsSection.ProjectName.Value.trim();
    const Check = State.ProjectFieldsSection.Hint.NameCheck;

    if (Name === '')
    {
        return null;
    }

    if (Check != null && Check.Name === Name && Check.TypeId === State.TypePickerSection.Type.Selected && Check.Issue != null)
    {
        return NameIssueHints[Check.Issue];
    }

    return InvalidFolderNamePattern.test(Name) ? Strings.Hints.InvalidFolderName : null;
}

export function SelectProjectRoot(State: BootstrapBasePanelState): string
{
    const Name = State.ProjectFieldsSection.ProjectName.Value.trim();
    const Target = State.ProjectFieldsSection.TargetPath.Value.trim();

    return Name === '' || Target === '' ? '' : JoinPath(Target, Name);
}

export function SelectRootExists(State: BootstrapBasePanelState): boolean
{
    const RootCheck = State.ProjectFieldsSection.Hint.RootCheck;

    return RootCheck != null
        && RootCheck.ProjectRoot === SelectProjectRoot(State)
        && RootCheck.Exists;
}

// 생성 엔진을 찾지 못했다는 안내. 엔진이 있거나 목록을 아직 받지 않았으면 null.
export function SelectEngineNotice(State: BootstrapBasePanelState): string | null
{
    return State.Catalog != null && State.Catalog.IsEngineFound === false ? Strings.Notice.EngineMissing(State.Catalog.EngineRoot) : null;
}

// 폴더 존재 확인이 아직 끝나지 않은 순간에는 막지 않는다. 실행 직전에 만들기와 미리 실행의 Action이 다시 확인한다.
export function SelectIsBlocked(State: BootstrapBasePanelState): boolean
{
    return State.Catalog == null
        || State.Catalog.IsEngineFound === false
        || SelectTypeOption(State) == null
        || SelectProjectRoot(State) === ''
        || SelectNameError(State) != null
        || (SelectRootExists(State) && State.ProjectFieldsSection.Reuse.IsOn === false);
}

export function SelectCompatibleAddons(State: BootstrapBasePanelState): EngineAddon[]
{
    const ProjectType = State.TypePickerSection.Type.Selected;

    if (State.Catalog == null || ProjectType == null)
    {
        return [];
    }

    return State.Catalog.Addons.filter((Addon) => Addon.ProjectTypes.includes(ProjectType));
}

export function SelectPickedAddonIds(State: BootstrapBasePanelState): string[]
{
    const IsOn = State.OptionsSection.Addon.IsOn;

    return SelectCompatibleAddons(State)
        .filter((Addon) => IsOn[Addon.Id] === true)
        .map((Addon) => Addon.Id);
}

// 화면 없이 같은 설정으로 실행하는 명령. 명령 계통의 Project.Create, Project.Preview가 받는 형식과 같다.
// 프레임워크 초기화와 Git은 기본으로 켜져 있어서, 껐을 때만 인자가 붙는다.
export function BuildCommandPreview(State: BootstrapBasePanelState, IsPreview = false): string
{
    const Fields = State.ProjectFieldsSection;
    const Options = State.OptionsSection;
    const ProjectType = State.TypePickerSection.Type.Selected;
    const Parts = [
        EngineProfile.CliCommand,
        'call',
        IsPreview ? 'Project.Preview' : 'Project.Create',
        `--ProjectType=${ProjectType ?? '<type>'}`,
        `--Name=${QuoteIfNeeded(Fields.ProjectName.Value.trim() || '<name>')}`,
        `--Path=${QuoteIfNeeded(Fields.TargetPath.Value.trim() || '<path>')}`,
    ];

    if (Options.InitFramework.IsOn === false)
    {
        Parts.push('--Framework=false');
    }

    if (Options.Git.IsOn === false)
    {
        Parts.push('--Git=false');
    }

    if (Fields.Reuse.IsOn)
    {
        Parts.push('--Reuse=true');
    }

    if (ProjectType === WxtProjectTypeId && Fields.Screen.Selected !== WxtEntryOptions[0].Id)
    {
        Parts.push(`--Screen=${Fields.Screen.Selected}`);
    }

    const PickedAddonIds = SelectPickedAddonIds(State);

    if (PickedAddonIds.length > 0)
    {
        Parts.push(`--Addons=${PickedAddonIds.join(',')}`);
    }

    return Parts.join(' ');
}

export function BuildBootstrapRequest(
    State: BootstrapBasePanelState,
    RunId: string,
    IsDryRun: boolean,
): BootstrapRequest
{
    const Fields = State.ProjectFieldsSection;
    const ProjectType = State.TypePickerSection.Type.Selected;

    return {
        RunId,
        ProjectType: ProjectType ?? '',
        ProjectName: Fields.ProjectName.Value.trim(),
        TargetPath: Fields.TargetPath.Value.trim(),
        InitFramework: State.OptionsSection.InitFramework.IsOn,
        Git: State.OptionsSection.Git.IsOn,
        UseExistingRoot: Fields.Reuse.IsOn,
        WxtUiEntry: ProjectType === WxtProjectTypeId ? Fields.Screen.Selected : null,
        Addons: SelectPickedAddonIds(State),
        DryRun: IsDryRun,
    };
}

export function SelectTypeTiles(State: BootstrapBasePanelState): TypeTileView[]
{
    const Supported = State.Catalog?.ProjectTypes ?? [];

    return ProjectTypeOptions
        .filter((Option) => State.Catalog == null || Supported.includes(Option.Id))
        .map((Option) => ({
            Id: Option.Id,
            Label: Option.Label,
            Tech: Option.Tech,
            IconId: Option.IconId,
            IsSelected: Option.Id === State.TypePickerSection.Type.Selected,
        }));
}

export function SelectAddonViews(State: BootstrapBasePanelState): AddonView[]
{
    const IsOn = State.OptionsSection.Addon.IsOn;

    return SelectCompatibleAddons(State).map((Addon) => ({
        Id: Addon.Id,
        Label: Addon.Label,
        Summary: Strings.AddonSummaries[Addon.Id] ?? '',
        IsSelected: IsOn[Addon.Id] === true,
    }));
}

export function SelectWxtSegments(State: BootstrapBasePanelState): SegmentView[]
{
    if (State.TypePickerSection.Type.Selected !== WxtProjectTypeId)
    {
        return [];
    }

    return WxtEntryOptions.map((Option) => ({
        Id: Option.Id,
        Label: Option.Label,
        IsSelected: Option.Id === State.ProjectFieldsSection.Screen.Selected,
    }));
}

// 이름과 위치 칸 아래의 안내. 문제가 있을 때만 보여준다.
export function SelectFieldHint(State: BootstrapBasePanelState): FieldHintView | null
{
    const NameError = SelectNameError(State);

    if (NameError != null)
    {
        return { Kind: 'Error', Message: NameError };
    }

    if (SelectRootExists(State) === false)
    {
        return null;
    }

    return State.ProjectFieldsSection.Reuse.IsOn
        ? { Kind: 'Reusing', ProjectRoot: SelectProjectRoot(State) }
        : { Kind: 'FolderExists' };
}
