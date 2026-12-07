import { Strings } from '@/core/localization/Strings';
import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { BuildCommandPreview } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 지금 설정의 실행 명령을 클립보드에 복사하고, 명령 창을 닫고, 복사했다는 알림을 잠깐 보인다.
export class CopyCommandAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<void>>
    {
        await RemoteManagerOf('DesktopShellManager').CopyText(BuildCommandPreview(Context.GetState()));

        Context.UIStateEdit.ActionDockSection.SetCommandOpen(false);
        Context.UIStateEdit.ActionDockSection.SetToast(Strings.Dock.Copied);
        return Success();
    }
}
