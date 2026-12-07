import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import type { ToolCheckRequest, ToolStatus } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { BuildToolCheckRequest, SelectToolCheckKey } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTools';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

export interface CheckToolsInput
{
    // true면 이 PC에서 도구를 다시 찾는다. 앱을 켜 둔 채로 직접 설치했거나, 실행하는 동안 달라졌을 수 있을 때.
    // false면 찾아 둔 것으로 판단만 한다.
    IsFresh: boolean;
}

// 지금 설정에 필요한데 이 PC에 준비되지 않은 도구를 확인해서 기록하고, 그 목록을 돌려준다.
// 설정을 바꾼 곳(타입, 프레임워크 초기화, Git, 추가 기능)이 바꾼 뒤에 부르고, 다시 확인 버튼, 설정 화면으로 돌아오기, 새 프로젝트, 도구를 지운 뒤에도 부른다.
export class CheckToolsAction extends Action<CheckToolsInput, ToolStatus[], BootstrapBasePanelActionContext>
{
    protected async Run(Input: CheckToolsInput, Context: BootstrapBasePanelActionContext): Promise<ActionResult<ToolStatus[]>>
    {
        const Current = Context.GetState();
        const Request = BuildToolCheckRequest(Current);
        const Key = SelectToolCheckKey(Current);

        // 타입을 고르지 않았으면 필요한 도구도 없다. 없는 도구는 빈 목록이 답이다.
        if (Request == null || Key == null)
        {
            return Success([]);
        }

        const Missing = await this.FindMissing(Request, Input.IsFresh);

        // 답이 오는 사이에 설정이 또 바뀌었으면 이 답은 지금 설정의 것이 아니라서 기록하지 않는다. 바뀐 설정의 확인이 따로 돈다.
        if (SelectToolCheckKey(Context.GetState()) === Key)
        {
            Context.UIStateEdit.ToolNoticeSection.SetToolCheck({ Key, Missing });
        }

        return Success(Missing);
    }

    private FindMissing(Request: ToolCheckRequest, IsFresh: boolean): Promise<ToolStatus[]>
    {
        if (IsFresh)
        {
            return RemoteManagerOf('ToolReadinessManager').Recheck(Request);
        }

        return RemoteManagerOf('ToolReadinessManager').Check(Request);
    }
}
