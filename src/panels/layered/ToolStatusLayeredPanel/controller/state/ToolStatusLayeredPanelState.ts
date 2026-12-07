import { InitialToolStatusActionSectionState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusActionSectionState';
import type { ToolStatusActionSectionState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusActionSectionState';
import { InitialToolStatusListSectionState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusListSectionState';
import type { ToolStatusListSectionState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusListSectionState';

// 도구 상태 창의 상태. Section마다의 상태를 화면 순서로 모은 것이다. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit의 setter로만 바꾼다. 머리 Section(ToolStatusHeaderSection)은 기억할 것이 없다.
export interface ToolStatusLayeredPanelState
{
    ToolStatusListSection: ToolStatusListSectionState;
    ToolStatusActionSection: ToolStatusActionSectionState;
}

export const InitialToolStatusLayeredPanelState: ToolStatusLayeredPanelState = {
    ToolStatusListSection: InitialToolStatusListSectionState,
    ToolStatusActionSection: InitialToolStatusActionSectionState,
};
