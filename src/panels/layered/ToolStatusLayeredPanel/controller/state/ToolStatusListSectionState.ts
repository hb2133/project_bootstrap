import type { ToolId } from '@/define/ToolTypes';
import type { ToolStatusRow } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import type { ToolStatusMessage, ToolStatusRowView } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelTypes';

// ToolStatusListSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.ToolStatusListSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다. 같은 꼴이 반복되는 요소(Tool-<id>, Reset-<id>)는 묶음 하나다.
// 계산해서 정하는 칸(Tool.Views)은 목록이나 지우기를 바꾼 Action이 기록하고, Section은 그대로 그린다.
export interface ToolStatusListSectionState
{
    // 도구 줄 (Tool-<id>). Rows는 도구마다의 지금 모습이고 처음 목록을 받기 전이면 null. Views는 줄마다 보일 모양.
    Tool: { Rows: ToolStatusRow[] | null; Views: ToolStatusRowView[] };
    // 지우기 버튼 (Reset-<id>). 지우는 중인 도구. 없으면 null.
    Reset: { ResettingId: ToolId | null };
    // 목록 아래 한 줄 알림 (Message). 지우기의 결과.
    Message: { Value: ToolStatusMessage | null };
}

export const InitialToolStatusListSectionState: ToolStatusListSectionState = {
    Tool: { Rows: null, Views: [] },
    Reset: { ResettingId: null },
    Message: { Value: null },
};
