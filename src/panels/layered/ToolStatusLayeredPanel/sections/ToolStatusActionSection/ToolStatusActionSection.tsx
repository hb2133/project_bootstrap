import { UseToolStatusLayeredPanelActions } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelActionMap';
import type { ToolStatusLabels } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelTypes';
import { UseToolStatusLayeredPanelUIStateEdit } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';
import type { ToolStatusActionSectionState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusActionSectionState';

type ToolStatusActionSectionProps = {
    Labels: ToolStatusLabels;
    State: ToolStatusActionSectionState;
};

function RefreshIcon()
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M13.2 7.6A5.2 5.2 0 0 0 3.6 4.9" />
            <path d="M2.8 8.4a5.2 5.2 0 0 0 9.6 2.7" />
            <path d="M3.4 2.4v2.7h2.7M12.6 13.6v-2.7H9.9" />
        </svg>
    );
}

// 창의 바닥: 다시 확인, 닫기.
export function ToolStatusActionSection(Props: ToolStatusActionSectionProps)
{
    const UIStateEdit = UseToolStatusLayeredPanelUIStateEdit();
    const Actions = UseToolStatusLayeredPanelActions();

    // 다시 확인: 앞의 안내(지운 결과 등)를 지우고 목록을 다시 받는다.
    const HandleRecheck = async () =>
    {
        UIStateEdit.ToolStatusListSection.SetMessage(null);
        await Actions.InspectTools();
    };

    return (
        <footer className="ToolStatusActions" data-ue-component="ToolStatusActionSection" data-ue-root>
            <button
                className="Btn Btn--ghost ToolStatusActions__recheck"
                type="button"
                data-ue-name="Recheck"
                data-busy={Props.State.Recheck.IsBusy}
                disabled={Props.State.Recheck.IsEnabled === false}
                onClick={() => void HandleRecheck()}
            >
                <RefreshIcon />
                {Props.State.Recheck.IsBusy ? Props.Labels.Rechecking : Props.Labels.Recheck}
            </button>
            <button className="Btn Btn--primary" type="button" autoFocus data-ue-name="Close" onClick={() => void Actions.CloseToolStatus()}>{Props.Labels.Close}</button>
        </footer>
    );
}
