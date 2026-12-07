import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import { ToolStatusLayeredPanelId } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanelInterface';

// 도구 상태 창을 이 화면 위에 연다. 이미 열려 있으면 할 일이 없다.
// 그 창의 닫기 요청은 이 화면의 창 목록에서 빼는 것으로 끝난다. 창 안의 일(도구 목록, 지우기)은 그 창의 Controller가 맡는다.
export class OpenToolStatusAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected Run(Input: void, Context: BootstrapBasePanelActionContext): ActionResult<void>
    {
        const Edit = Context.UIStateEdit.Panel;

        if (Context.GetState().LayeredStack.some((Entry) => Entry.PanelId === ToolStatusLayeredPanelId))
        {
            return Success();
        }

        Edit.SetLayerOpened({
            PanelId: ToolStatusLayeredPanelId,
            Phase: 'visible',
            OnRequestClose: () => Edit.SetLayerClosed(ToolStatusLayeredPanelId),
        });
        return Success();
    }
}
