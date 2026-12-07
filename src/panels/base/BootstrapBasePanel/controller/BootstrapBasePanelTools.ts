import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolCheckRequest, ToolStatus } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import { SelectIsBlocked, SelectPickedAddonIds } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import type { ToolNoticeView } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelState } from '@/panels/base/BootstrapBasePanel/controller/state/BootstrapBasePanelState';

// 메인 Controller의 보조 파일: 필요한 도구.
// 지금 설정에 필요한 도구를 무엇으로 확인할지, 무엇이 준비되지 않았는지, 그 안내에 무엇을 보여줄지를 여기서 만든다.

// 필요한 도구는 타입, 프레임워크 초기화, Git 설정으로 정해진다.
// 고른 추가 기능도 본다. 추가 기능이 설치하는 패키지에 따라 필요한 Node.js 버전이 달라진다.
export function SelectToolCheckKey(State: BootstrapBasePanelState): string | null
{
    const ProjectType = State.TypePickerSection.Type.Selected;
    const Options = State.OptionsSection;

    return ProjectType == null
        ? null
        : `${ProjectType}|${Options.InitFramework.IsOn}|${Options.Git.IsOn}|${SelectPickedAddonIds(State).join(',')}`;
}

export function BuildToolCheckRequest(State: BootstrapBasePanelState): ToolCheckRequest | null
{
    const ProjectType = State.TypePickerSection.Type.Selected;
    const Options = State.OptionsSection;

    return ProjectType == null
        ? null
        : { ProjectType, InitFramework: Options.InitFramework.IsOn, Git: Options.Git.IsOn, Addons: SelectPickedAddonIds(State) };
}

export function SelectMissingTools(State: BootstrapBasePanelState): ToolStatus[]
{
    const Check = State.ToolNoticeSection.ToolNotice.Check;

    return Check != null && Check.Key === SelectToolCheckKey(State) ? Check.Missing : [];
}

// 안내에 보여줄 목록. 같은 타입에서 설정만 바꾼 직후에는 새 확인 결과가 올 때까지 이전 결과를 그대로 보여준다.
// 그러지 않으면 설정을 바꿀 때마다 안내가 닫혔다가 다시 열린다. 타입을 바꾸면 이전 결과는 바로 버린다.
function SelectDisplayedMissingTools(State: BootstrapBasePanelState): ToolStatus[]
{
    const Check = State.ToolNoticeSection.ToolNotice.Check;
    const ProjectType = State.TypePickerSection.Type.Selected;

    return Check != null && ProjectType != null && Check.Key.startsWith(`${ProjectType}|`)
        ? Check.Missing
        : [];
}

// 미리 실행은 도구가 없어도 되지만, 실제로 만들려면 도구가 준비되어 있어야 한다.
export function SelectIsCreateBlocked(State: BootstrapBasePanelState): boolean
{
    return SelectIsBlocked(State)
        || SelectMissingTools(State).length > 0
        || State.ToolNoticeSection.ToolNotice.Install.Phase === 'Installing';
}

// 보일 도구 안내. 설정 화면에서, 도구가 없거나 설치 중일 때만 있고 아니면 null이다. 설정 검사(CheckSetupAction)가 부른다.
export function SelectToolNotice(State: BootstrapBasePanelState): ToolNoticeView | null
{
    if (State.Run.Phase !== 'Idle')
    {
        return null;
    }

    const Install = State.ToolNoticeSection.ToolNotice.Install;

    if (Install.Phase === 'Installing')
    {
        const Title = Install.Total > 1
            ? Strings.Tools.InstallingOf(Install.ToolName, Install.Index, Install.Total)
            : Strings.Tools.Installing(Install.ToolName);

        return {
            Mode: 'Installing',
            Message: Install.ToolName === '' ? Strings.Tools.Preparing : Title,
            Detail: Install.Line === '' ? null : Install.Line,
            Percent: Install.Ratio == null ? null : Math.round(Install.Ratio * 1000) / 10,
            CanInstall: false,
            NeedsGuide: false,
            CanRecheck: false,
            InstallLabel: '',
            GuideLabel: '',
        };
    }

    if (Install.Phase === 'Done')
    {
        return { Mode: 'Done', Message: Strings.Tools.Done, Detail: null, Percent: null, CanInstall: false, NeedsGuide: false, CanRecheck: false, InstallLabel: '', GuideLabel: '' };
    }

    const Missing = SelectDisplayedMissingTools(State);

    if (Missing.length === 0)
    {
        return null;
    }

    // 설치에 실패한 뒤에 설정을 바꿨으면 필요한 도구가 달라졌으므로 그 실패는 보이지 않는다.
    if (Install.Phase === 'Failed' && Install.Key === SelectToolCheckKey(State))
    {
        return {
            Mode: 'Failed',
            Message: Strings.Tools.Failed,
            Detail: Install.Message,
            Percent: null,
            CanInstall: true,
            NeedsGuide: true,
            CanRecheck: false,
            InstallLabel: Strings.Tools.Retry,
            GuideLabel: Strings.Tools.OpenGuide,
        };
    }

    const Names = Missing.map((Tool) => Tool.Name).join(', ');
    const IsUpdate = Missing.every((Tool) => Tool.IsOutdated);
    // 버전이 낮은 것은 지금 버전과 필요한 버전을, 자동으로 설치할 수 없는 것은 그 이유를 보여준다. 같은 말은 한 번만 적는다.
    const Details = [
        ...(IsUpdate ? Missing.map((Tool) => SayMessage(Strings.ToolMessages, Tool.Issue)) : []),
        ...Missing.flatMap((Tool) => (Tool.InstallBlockReason == null ? [] : [SayMessage(Strings.ToolMessages, Tool.InstallBlockReason)])),
    ];

    // 모두 앱이 설치할 수 있으면 설치 버튼을, 아니면 직접 설치하도록 안내 버튼과 다시 확인 버튼을 보인다.
    const CanInstall = Missing.every((Tool) => Tool.CanInstall);

    return {
        Mode: CanInstall ? 'Missing' : 'Manual',
        Message: IsUpdate ? Strings.Tools.NeedUpdate(Names) : Strings.Tools.NeedInstall(Names),
        Detail: Details.length > 0 ? [...new Set(Details)].join(' · ') : null,
        Percent: null,
        CanInstall,
        NeedsGuide: CanInstall === false,
        CanRecheck: CanInstall === false,
        InstallLabel: IsUpdate ? Strings.Tools.Update : Strings.Tools.Install,
        GuideLabel: Strings.Tools.OpenGuide,
    };
}
