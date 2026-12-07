import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 실행 중인 생성 작업을 중단한다. 화면은 exit event가 들어오면 바뀐다 (구독 Controller).
// 이미 끝난 실행이면 Manager가 던진다. 그때는 실패로 돌아오고 화면은 그대로다.
export class CancelRunAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<void>>
    {
        const RunId = Context.GetState().Run.RunId;

        if (RunId != null)
        {
            await RemoteManagerOf('GenerationRunManager').Cancel(RunId);
        }

        return Success();
    }
}
