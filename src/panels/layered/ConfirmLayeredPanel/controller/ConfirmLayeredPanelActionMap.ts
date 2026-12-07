import { createContext, useContext } from 'react';
import type { BoundActions } from '@/panels/ActionTypes';
import { AnswerAction } from '@/panels/layered/ConfirmLayeredPanel/controller/actions/answer/AnswerAction';

// ConfirmLayeredPanel의 Action 등록표. 이 창에서 하는 일은 답하기 하나다.
export const ConfirmLayeredPanelActionMap = {
    // answer/ — 확인 또는 취소
    Answer: new AnswerAction(),
};

// Controller가 이 표로 묶은 Action. root와 Section이 부른다.
export type ConfirmLayeredPanelActions = BoundActions<typeof ConfirmLayeredPanelActionMap>;

// Section이 root를 거치지 않고 묶인 Action을 쓰는 길. root가 Controller의 묶음을 이 Provider로 건넨다.
export const ConfirmLayeredPanelActionBundle = createContext<ConfirmLayeredPanelActions | null>(null);

export function UseConfirmLayeredPanelActions(): ConfirmLayeredPanelActions
{
    const Actions = useContext(ConfirmLayeredPanelActionBundle);

    if (Actions == null)
    {
        throw new Error('UseConfirmLayeredPanelActions was called outside ConfirmLayeredPanel.');
    }

    return Actions;
}
