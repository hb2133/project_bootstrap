import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { ConfirmLayeredPanelActionContext } from '@/panels/layered/ConfirmLayeredPanel/controller/ConfirmLayeredPanelTypes';

export interface AnswerInput
{
    Confirmed: boolean;
}

// 확인 창에 답한다. 확인이면 끝났다고 알리고, 아니면 취소로 닫아 달라고 한다.
// 무엇을 실행할지는 모른다. 실행은 이 창을 연 BasePanel이 맡는다.
export class AnswerAction extends Action<AnswerInput, void, ConfirmLayeredPanelActionContext>
{
    protected Run(Input: AnswerInput, Context: ConfirmLayeredPanelActionContext): ActionResult<void>
    {
        if (Input.Confirmed)
        {
            Context.Screen.Complete();
            return Success();
        }

        Context.Screen.RequestClose('cancel');
        return Success();
    }
}
