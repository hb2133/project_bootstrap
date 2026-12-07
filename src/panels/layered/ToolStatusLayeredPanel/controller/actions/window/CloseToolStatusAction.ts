import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { ToolStatusLayeredPanelActionContext } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';

// 도구 상태 창을 닫아 달라고 한다. 닫는 것은 이 창을 연 BasePanel이 한다.
export class CloseToolStatusAction extends Action<void, void, ToolStatusLayeredPanelActionContext>
{
    protected Run(Input: void, Context: ToolStatusLayeredPanelActionContext): ActionResult<void>
    {
        Context.Screen.RequestClose('cancel');
        return Success();
    }
}
