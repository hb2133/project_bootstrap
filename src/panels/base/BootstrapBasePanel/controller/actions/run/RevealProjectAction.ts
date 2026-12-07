import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 만들어진 프로젝트 폴더를 탐색기에서 연다. 열지 못해도 생성 결과에는 영향이 없다.
export class RevealProjectAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<void>>
    {
        await RemoteManagerOf('DesktopShellManager').RevealPath(Context.GetState().Run.ProjectRoot);
        return Success();
    }
}
