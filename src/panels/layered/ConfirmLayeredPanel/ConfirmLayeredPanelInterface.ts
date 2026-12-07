import type { LayeredCloseReason } from '@/app/frontend/panel_layer/PanelLayerTypes';

export const ConfirmLayeredPanelId = 'ConfirmLayeredPanel';

export interface ConfirmLayeredPanelRow
{
    Label: string;
    Value: string;
}

export interface ConfirmLayeredPanelPayload
{
    Title: string;
    Path: string | null;
    Rows: ConfirmLayeredPanelRow[];
    ConfirmLabel: string;
    CancelLabel: string;
}

export interface ConfirmLayeredPanelBindings
{
    // 확인은 OnComplete(), 취소는 OnRequestClose('cancel')로 온다. 돌려줄 값이 없어서 Result는 두지 않는다.
    OnComplete: () => void;
    OnRequestClose: (Reason: LayeredCloseReason) => void;
}
