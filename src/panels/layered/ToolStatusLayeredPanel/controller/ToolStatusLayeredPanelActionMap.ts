import { createContext, useContext } from 'react';
import type { BoundActions } from '@/panels/ActionTypes';
import { InspectToolsAction } from '@/panels/layered/ToolStatusLayeredPanel/controller/actions/tools/InspectToolsAction';
import { ResetToolAction } from '@/panels/layered/ToolStatusLayeredPanel/controller/actions/tools/ResetToolAction';
import { CloseToolStatusAction } from '@/panels/layered/ToolStatusLayeredPanel/controller/actions/window/CloseToolStatusAction';

// ToolStatusLayeredPanel의 Action 등록표. 이 창이 하는 일(동사)의 목차다. actions/의 영역 폴더마다 한 묶음으로 모으고, 묶음 앞에 폴더 이름을 단다.
// 알림 지우기처럼 들어온 값을 그대로 기록하는 일은 여기에 없다. Controller의 UIStateEdit로 기록한다.
// 줄의 모양은 목록이나 지우기를 바꾼 Action이 하는 도중에도 함께 기록한다 (보조 파일 Rows의 계산).
export const ToolStatusLayeredPanelActionMap = {
    // tools/ — 창이 열릴 때 (Controller), 다시 확인 버튼 (그 버튼은 앞의 알림을 지운 뒤에 부른다)
    InspectTools: new InspectToolsAction(),
    ResetTool: new ResetToolAction(),

    // window/ — 닫기. 닫는 것은 이 창을 연 BasePanel이 한다.
    CloseToolStatus: new CloseToolStatusAction(),
};

// Controller가 이 표로 묶은 Action. root와 Section이 부른다.
export type ToolStatusLayeredPanelActions = BoundActions<typeof ToolStatusLayeredPanelActionMap>;

// Section이 root를 거치지 않고 묶인 Action을 쓰는 길. root가 Controller의 묶음을 이 Provider로 건넨다.
export const ToolStatusLayeredPanelActionBundle = createContext<ToolStatusLayeredPanelActions | null>(null);

export function UseToolStatusLayeredPanelActions(): ToolStatusLayeredPanelActions
{
    const Actions = useContext(ToolStatusLayeredPanelActionBundle);

    if (Actions == null)
    {
        throw new Error('UseToolStatusLayeredPanelActions was called outside ToolStatusLayeredPanel.');
    }

    return Actions;
}
