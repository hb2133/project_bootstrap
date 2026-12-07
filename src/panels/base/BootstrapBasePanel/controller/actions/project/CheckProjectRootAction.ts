import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { SelectProjectRoot } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 만들려는 위치(위치 + 이름)에 같은 이름의 폴더가 이미 있는지 확인해서 기록하고, 있는지를 돌려준다.
// 이름이나 위치가 바뀌어 입력이 멈춘 뒤에 Controller가 부른다. 실행 중이거나 만들 위치가 정해지지 않았으면 할 일이 없다.
export class CheckProjectRootAction extends Action<void, boolean, BootstrapBasePanelActionContext>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<boolean>>
    {
        const Current = Context.GetState();
        const ProjectRoot = SelectProjectRoot(Current);

        if (Current.Run.Phase !== 'Idle' || ProjectRoot === '')
        {
            return Success(false);
        }

        const Exists = await RemoteManagerOf('DesktopShellManager').CheckProjectRoot(ProjectRoot);

        // 답이 오는 사이에 이름이나 위치가 바뀌었으면 이 답은 지금 위치의 것이 아니라서 기록하지 않는다. 바뀐 위치의 확인이 따로 돈다.
        if (SelectProjectRoot(Context.GetState()) === ProjectRoot)
        {
            Context.UIStateEdit.ProjectFieldsSection.SetRootCheck({ ProjectRoot, Exists });
        }

        return Success(Exists);
    }
}
