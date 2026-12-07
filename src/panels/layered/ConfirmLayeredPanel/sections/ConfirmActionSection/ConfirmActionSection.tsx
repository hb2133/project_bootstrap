import { UseConfirmLayeredPanelActions } from '@/panels/layered/ConfirmLayeredPanel/controller/ConfirmLayeredPanelActionMap';

type ConfirmActionSectionProps = {
    ConfirmLabel: string;
    CancelLabel: string;
};

export function ConfirmActionSection(Props: ConfirmActionSectionProps)
{
    const Actions = UseConfirmLayeredPanelActions();

    return (
        <div className="ConfirmActions" data-ue-component="ConfirmActionSection" data-ue-root>
            <button className="Btn" type="button" data-ue-name="Cancel" onClick={() => void Actions.Answer({ Confirmed: false })}>{Props.CancelLabel}</button>
            <button className="Btn Btn--primary" type="button" autoFocus data-ue-name="Confirm" onClick={() => void Actions.Answer({ Confirmed: true })}>{Props.ConfirmLabel}</button>
        </div>
    );
}
