import { UseBootstrapBasePanelActions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import { UseBootstrapBasePanelUIStateEdit } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import type { ProjectFieldsLabels } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { ProjectFieldsSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/ProjectFieldsSectionState';
import { FieldHint } from '@/panels/base/BootstrapBasePanel/sections/ProjectFieldsSection/fragments/FieldHint';
import './ProjectFieldsSection.css';

type ProjectFieldsSectionProps = {
    Labels: ProjectFieldsLabels;
    State: ProjectFieldsSectionState;
};

export function ProjectFieldsSection(Props: ProjectFieldsSectionProps)
{
    const UIStateEdit = UseBootstrapBasePanelUIStateEdit();
    const Actions = UseBootstrapBasePanelActions();
    const State = Props.State;

    // 이름이나 위치를 바꾸면 다른 폴더가 되므로 "기존 폴더에 추가"는 끈다. 이름이 바뀌면 그 타입의 이름 규칙에 맞는지 다시 확인하고 검사한다.
    const HandleName = async (Name: string) =>
    {
        UIStateEdit.ProjectFieldsSection.SetProjectName(Name);
        UIStateEdit.ProjectFieldsSection.SetReuse(false);
        await Actions.CheckName();
        await Actions.CheckSetup();
    };

    const HandleTargetPath = async (Value: string) =>
    {
        UIStateEdit.ProjectFieldsSection.SetTargetPath(Value);
        UIStateEdit.ProjectFieldsSection.SetReuse(false);
        await Actions.CheckSetup();
    };

    const HandleBrowse = async () =>
    {
        await Actions.BrowseTarget();
        await Actions.CheckSetup();
    };

    const HandleScreen = async (ScreenId: string) =>
    {
        UIStateEdit.ProjectFieldsSection.SetScreen(ScreenId);
        await Actions.CheckSetup();
    };

    const HandleReuse = async (IsOn: boolean) =>
    {
        UIStateEdit.ProjectFieldsSection.SetReuse(IsOn);
        await Actions.CheckSetup();
    };

    return (
        <section className="ProjectFields" data-ue-component="ProjectFieldsSection" data-ue-root>
            <div className="Card">
                <label className="ProjectFields__row">
                    <span className="ProjectFields__label">{Props.Labels.NameLabel}</span>
                    <input
                        className="ProjectFields__input"
                        type="text"
                        data-ue-name="ProjectName"
                        value={State.ProjectName.Value}
                        placeholder={Props.Labels.NamePlaceholder}
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={State.ProjectName.IsInvalid}
                        onChange={(Event) => void HandleName(Event.target.value)}
                    />
                    <span />
                </label>
                <div className="ProjectFields__row">
                    <label className="ProjectFields__label" htmlFor="ProjectFieldsTargetPath">{Props.Labels.LocationLabel}</label>
                    <input
                        className="ProjectFields__input ProjectFields__input--path"
                        id="ProjectFieldsTargetPath"
                        type="text"
                        data-ue-name="TargetPath"
                        value={State.TargetPath.Value}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(Event) => void HandleTargetPath(Event.target.value)}
                    />
                    <button className="Btn Btn--small Btn--ghost" type="button" data-ue-name="BrowseTarget" onClick={() => void HandleBrowse()}>
                        {Props.Labels.ChangeLocation}
                    </button>
                </div>
                {State.Screen.Segments.length > 0 && (
                    <div className="ProjectFields__row">
                        <span className="ProjectFields__label">{Props.Labels.ScreenLabel}</span>
                        <div className="ProjectFields__segments" role="radiogroup" aria-label={Props.Labels.ScreenGroupLabel}>
                            {State.Screen.Segments.map((Segment) => (
                                <button
                                    key={Segment.Id}
                                    className="ProjectFields__segment"
                                    type="button"
                                    role="radio"
                                    data-ue-name={`Screen.${Segment.Id}`}
                                    aria-checked={Segment.IsSelected}
                                    title={Segment.Id}
                                    onClick={() => void HandleScreen(Segment.Id)}
                                >
                                    {Segment.Label}
                                </button>
                            ))}
                        </div>
                        <span />
                    </div>
                )}
            </div>
            {State.Hint.View != null && (
                <FieldHint
                    Labels={Props.Labels.Hint}
                    Hint={State.Hint.View}
                    OnEnableReuse={() => void HandleReuse(true)}
                    OnDisableReuse={() => void HandleReuse(false)}
                />
            )}
        </section>
    );
}
