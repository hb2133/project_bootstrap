import type { LayeredCloseReason } from '@/app/frontend/panel_layer/PanelLayerTypes';
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import type { ToolResetConfirmRequest } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanelInterface';

// 도구 상태 창이 쓰는 자료형. 상태의 칸에 담기는 표시용 자료형, Section에 내려주는 고정 글자, Action이 받는 것. 상태의 모양과 처음 값은 state/에 있다.

// 상태의 색. ok: 준비됨, warn: 있는데 쓸 수 없음 (응답 없음, PATH에 없음), off: 없음.
export type ToolStatusTone = 'ok' | 'warn' | 'off';

export interface ToolStatusRowView
{
    Id: ToolId;
    Name: string;
    Tone: ToolStatusTone;
    // 줄의 오른쪽 한 마디. 준비됐으면 버전, 아니면 상태 (없음, 응답 없음, PATH에 없음).
    Detail: string;
    // 줄에 보이는 위치. 길면 가운데를 줄여 끝의 파일 이름이 보이게 한다. 전체는 FullLocation. 없으면 줄이 하나다.
    Location: string | null;
    FullLocation: string | null;
    // 지우기 버튼. 이 앱이 설치해 둔 도구에만 있다.
    CanReset: boolean;
    // 지우기 버튼의 글. 휴지통 아이콘만 있는 버튼이라 마우스를 올렸을 때와 화면 읽기 프로그램에만 쓴다 ("<도구> 지우기").
    ResetTitle: string;
    IsResetting: boolean;
    IsResetDisabled: boolean;
}

// 목록 아래 한 줄 알림. 지우기의 결과를 보여 준다.
export interface ToolStatusMessage
{
    Text: string;
    Tone: 'ok' | 'error';
}

export interface ToolStatusLabels
{
    Title: string;
    Loading: string;
    Close: string;
    // 다시 확인 버튼의 글. 받는 중이면 Rechecking.
    Recheck: string;
    Rechecking: string;
}

/* ---------------- Action이 받는 것 ---------------- */

// Action이 화면에 하는 요청. 이 창을 연 BasePanel의 Bindings로 Controller가 넘긴다.
export interface ToolStatusLayeredPanelScreen
{
    // 지우기 전에 확인을 받는다. 확인 창은 이 창을 연 BasePanel이 띄운다. 사용자가 확인하면 true.
    ConfirmReset: (Request: ToolResetConfirmRequest) => Promise<boolean>;
    // 도구를 지웠다. BasePanel이 지금 설정에 필요한 도구를 다시 판단한다.
    NotifyToolsChanged: () => void;
    // 닫아 달라고 한다. 닫는 것은 이 창을 연 BasePanel이 한다.
    RequestClose: (Reason: LayeredCloseReason) => void;
}

// 이 창의 Action이 하려던 일을 못 했을 때의 까닭 (Fail의 Problem). 화면에는 그 Action이 UIStateEdit로 이미 기록했거나, 버튼이 꺼진 까닭으로 이미 보인다.
//   NotResettable  지울 수 없는 줄이거나 다른 도구를 지우는 중이다 (지우기 버튼이 없거나 꺼져 있다).
//   NotReset       도구를 지우지 못했다. Reason은 그 까닭이고, 알 수 없으면 null.
export type ToolStatusLayeredPanelProblem =
    | { Key: 'NotResettable' }
    | { Key: 'NotReset'; Reason: ToolMessage | null };
