import type { LayeredCloseReason } from '@/app/frontend/panel_layer/PanelLayerTypes';
import type { ActionContext } from '@/panels/ActionTypes';
import type { ConfirmLayeredPanelPayload } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';

// Action이 이 창에 하는 요청. 확인을 알리고 닫는 것은 Controller가 이 창을 연 쪽의 Bindings로 한다.
export interface ConfirmLayeredPanelScreen
{
    Complete: () => void;
    RequestClose: (Reason: LayeredCloseReason) => void;
}

// 이 창은 상태를 갖지 않는다. 받은 내용(Payload)을 그대로 읽고, 기록할 것(UIStateEdit)도 없다.
export type ConfirmLayeredPanelActionContext = ActionContext<ConfirmLayeredPanelPayload, Record<string, never>, ConfirmLayeredPanelScreen>;
