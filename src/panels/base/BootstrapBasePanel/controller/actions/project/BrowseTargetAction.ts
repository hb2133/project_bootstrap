import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// OS 폴더 선택 창으로 만들 위치를 고른다. 창은 지금 위치에서 열고, 취소하면 위치는 그대로다.
// 위치를 바꾸면 다른 폴더가 되므로 "기존 폴더에 추가"는 끈다 (위치 칸에 입력할 때와 같다).
export class BrowseTargetAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<void>>
    {
        const Selected = await RemoteManagerOf('DesktopShellManager').SelectDirectory(Context.GetState().ProjectFieldsSection.TargetPath.Value);

        if (Selected != null)
        {
            Context.UIStateEdit.ProjectFieldsSection.SetTargetPath(Selected);
            Context.UIStateEdit.ProjectFieldsSection.SetReuse(false);
        }

        return Success();
    }
}
