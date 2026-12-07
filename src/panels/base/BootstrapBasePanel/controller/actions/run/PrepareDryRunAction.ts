import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Fail, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { SelectIsBlocked, SelectProjectRoot } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import type { BootstrapBasePanelProblem } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 미리 실행 전의 확인. 설정과 폴더를 다시 확인한다. 다 되면 Success(true)이고, 부른 곳이 이어서 미리 실행을 시작한다 (StartGenerationAction).
// 미리 실행은 아무것도 만들지 않으므로 도구가 없어도 되고, 기존 폴더를 써도 다시 묻지 않는다.
export class PrepareDryRunAction extends Action<void, boolean, BootstrapBasePanelActionContext, BootstrapBasePanelProblem>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<boolean, BootstrapBasePanelProblem>>
    {
        const Current = Context.GetState();

        // 이미 실행 중이다. 할 일이 없으므로 시작하지 않는다.
        if (Current.Run.Phase === 'Running')
        {
            return Success(false);
        }

        // 미리 실행 버튼이 꺼져 있을 때다.
        if (SelectIsBlocked(Current))
        {
            return Fail({ Key: 'SetupBlocked' });
        }

        // 입력 직후에 눌러도 오래된 확인 결과로 실행하지 않도록 폴더를 다시 확인한다.
        const ProjectRoot = SelectProjectRoot(Current);
        const Exists = await RemoteManagerOf('DesktopShellManager').CheckProjectRoot(ProjectRoot);

        // 답이 오는 사이에 이름이나 위치가 바뀌었으면 이 답은 지금 위치의 것이 아니라서 기록하지 않는다.
        if (SelectProjectRoot(Context.GetState()) === ProjectRoot)
        {
            Context.UIStateEdit.ProjectFieldsSection.SetRootCheck({ ProjectRoot, Exists });
        }

        // 같은 이름의 폴더가 있는데 쓰겠다고 하지 않았다. 이름 칸 아래의 안내에서 사용자가 고른다.
        if (Exists && Context.GetState().ProjectFieldsSection.Reuse.IsOn === false)
        {
            return Fail({ Key: 'FolderExists' });
        }

        return Success(true);
    }
}
