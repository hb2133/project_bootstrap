import { createContext, useContext } from 'react';
import type { ToolId } from '@/define/ToolTypes';
import type { ToolStatusRow } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import type { ActionContext } from '@/panels/ActionTypes';
import type {
    ToolStatusLayeredPanelScreen,
    ToolStatusMessage,
    ToolStatusRowView,
} from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelTypes';
import type { ToolStatusLayeredPanelState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusLayeredPanelState';

// Controller의 보조 파일: 화면 상태를 기록하는 setter 묶음 (UIStateEdit).
// 이 창의 상태를 바꾸는 길은 이 묶음뿐이다. Section과 Action이 모두 이 묶음으로 기록한다.
// 묶음은 상태와 같은 모양이다 (state/). setter는 그 setter가 기록하는 칸이 있는 Section 이름 아래에 둔다.
// setter는 받은 값을 그 칸에 그대로 기록하기만 한다. 판단(함께 바뀌어야 하는 칸 맞추기)과 계산(줄의 모양, 다시 확인 버튼의 켜짐)은 Action이 해서 넘긴다.

export type ChangeToolStatusLayeredPanelState = (Next: (State: ToolStatusLayeredPanelState) => ToolStatusLayeredPanelState) => void;

export function CreateToolStatusLayeredPanelUIStateEdit(Change: ChangeToolStatusLayeredPanelState)
{
    return {
        ToolStatusListSection: {
            SetRows: (Rows: ToolStatusRow[] | null) =>
            {
                Change((State) => ({ ...State, ToolStatusListSection: { ...State.ToolStatusListSection, Tool: { ...State.ToolStatusListSection.Tool, Rows } } }));
            },

            SetRowViews: (Views: ToolStatusRowView[]) =>
            {
                Change((State) => ({ ...State, ToolStatusListSection: { ...State.ToolStatusListSection, Tool: { ...State.ToolStatusListSection.Tool, Views } } }));
            },

            SetMessage: (Value: ToolStatusMessage | null) =>
            {
                Change((State) => ({ ...State, ToolStatusListSection: { ...State.ToolStatusListSection, Message: { Value } } }));
            },

            SetResetting: (ResettingId: ToolId | null) =>
            {
                Change((State) => ({ ...State, ToolStatusListSection: { ...State.ToolStatusListSection, Reset: { ResettingId } } }));
            },
        },

        ToolStatusActionSection: {
            SetRecheckBusy: (IsBusy: boolean) =>
            {
                Change((State) => ({ ...State, ToolStatusActionSection: { Recheck: { ...State.ToolStatusActionSection.Recheck, IsBusy } } }));
            },

            SetRecheckEnabled: (IsEnabled: boolean) =>
            {
                Change((State) => ({ ...State, ToolStatusActionSection: { Recheck: { ...State.ToolStatusActionSection.Recheck, IsEnabled } } }));
            },
        },
    };
}

export type ToolStatusLayeredPanelUIStateEdit = ReturnType<typeof CreateToolStatusLayeredPanelUIStateEdit>;

// Action이 Run에서 받는 것. State와 UIStateEdit를 가리키므로 Types가 아니라 여기에 둔다 (Types는 State와 UIState를 가져오지 않는다).
export type ToolStatusLayeredPanelActionContext = ActionContext<ToolStatusLayeredPanelState, ToolStatusLayeredPanelUIStateEdit, ToolStatusLayeredPanelScreen>;

// Section이 root를 거치지 않고 setter 묶음을 쓰는 길. root가 Controller의 묶음을 이 Provider로 건넨다.
export const ToolStatusLayeredPanelUIStateEditBundle = createContext<ToolStatusLayeredPanelUIStateEdit | null>(null);

export function UseToolStatusLayeredPanelUIStateEdit(): ToolStatusLayeredPanelUIStateEdit
{
    const UIStateEdit = useContext(ToolStatusLayeredPanelUIStateEditBundle);

    if (UIStateEdit == null)
    {
        throw new Error('UseToolStatusLayeredPanelUIStateEdit was called outside ToolStatusLayeredPanel.');
    }

    return UIStateEdit;
}
