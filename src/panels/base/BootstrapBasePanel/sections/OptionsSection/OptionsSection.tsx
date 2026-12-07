import { UseBootstrapBasePanelActions } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelActionMap';
import { UseBootstrapBasePanelUIStateEdit } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import type { OptionsLabels } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { OptionsSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/OptionsSectionState';
import './OptionsSection.css';

type OptionsSectionProps = {
    Labels: OptionsLabels;
    State: OptionsSectionState;
};

export function OptionsSection(Props: OptionsSectionProps)
{
    const UIStateEdit = UseBootstrapBasePanelUIStateEdit();
    const Actions = UseBootstrapBasePanelActions();
    const State = Props.State;

    // 바꾼 것을 바로 보이고, 설정을 바꾸면 필요한 도구가 달라지므로 찾아 둔 것으로 다시 판단한 뒤 다시 검사한다.
    const HandleInitFramework = async (IsOn: boolean) =>
    {
        UIStateEdit.OptionsSection.SetInitFramework(IsOn);
        await Actions.CheckSetup();
        await Actions.CheckTools({ IsFresh: false });
        await Actions.CheckSetup();
    };

    const HandleGit = async (IsOn: boolean) =>
    {
        UIStateEdit.OptionsSection.SetGit(IsOn);
        await Actions.CheckSetup();
        await Actions.CheckTools({ IsFresh: false });
        await Actions.CheckSetup();
    };

    // 추가 기능이 설치하는 패키지에 따라 필요한 Node.js 버전이 달라진다.
    const HandleAddon = async (AddonId: string, IsOn: boolean) =>
    {
        UIStateEdit.OptionsSection.SetAddon(AddonId, IsOn);
        await Actions.CheckSetup();
        await Actions.CheckTools({ IsFresh: false });
        await Actions.CheckSetup();
    };

    return (
        <section data-ue-component="OptionsSection" data-ue-root>
            <div className="Options__group">
                <h2 className="GroupLabel">{Props.Labels.SettingsLabel}</h2>
                <div className="Card">
                    <label className="Options__row">
                        <span className="Options__text"><b className="Options__title">{Props.Labels.InitFramework}</b></span>
                        <input
                            className="Switch"
                            type="checkbox"
                            data-ue-name="InitFramework"
                            checked={State.InitFramework.IsOn}
                            onChange={(Event) => void HandleInitFramework(Event.target.checked)}
                        />
                    </label>
                    <label className="Options__row">
                        <span className="Options__text"><b className="Options__title">{Props.Labels.Git}</b></span>
                        <input
                            className="Switch"
                            type="checkbox"
                            data-ue-name="Git"
                            checked={State.Git.IsOn}
                            onChange={(Event) => void HandleGit(Event.target.checked)}
                        />
                    </label>
                </div>
            </div>
            {State.Addon.Items.length > 0 && (
                <div className="Options__group">
                    <h2 className="GroupLabel">{Props.Labels.AddonsLabel}</h2>
                    <div className="Options__addons">
                        {State.Addon.Items.map((Addon) => (
                            <label key={Addon.Id} className="Options__row Card" title={Addon.Summary}>
                                <span className="Options__text"><b className="Options__title">{Addon.Label}</b></span>
                                <input
                                    className="Switch"
                                    type="checkbox"
                                    data-ue-name={`Addon.${Addon.Id}`}
                                    checked={Addon.IsSelected}
                                    onChange={(Event) => void HandleAddon(Addon.Id, Event.target.checked)}
                                />
                            </label>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}
