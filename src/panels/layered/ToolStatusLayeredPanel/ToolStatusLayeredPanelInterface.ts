import type { LayeredCloseReason } from '@/app/frontend/panel_layer/PanelLayerTypes';

export const ToolStatusLayeredPanelId = 'ToolStatusLayeredPanel';

// 지우기 전에 사용자에게 보여 줄 내용. 확인 창은 이 창을 연 BasePanel이 띄운다.
export interface ToolResetConfirmRequest
{
    ToolName: string;
    InstallFolder: string;
    PathFolder: string;
}

// 이 창을 연 BasePanel이 넘겨주는 공개 함수.
export interface ToolStatusLayeredPanelBindings
{
    OnRequestClose: (Reason: LayeredCloseReason) => void;
    // 지우기 전에 확인을 받는다. 사용자가 확인하면 true.
    OnRequestResetConfirm: (Request: ToolResetConfirmRequest) => Promise<boolean>;
    // 도구를 지웠다. BasePanel이 지금 설정에 필요한 도구를 다시 판단한다.
    OnToolsChanged: () => void;
}
