import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Attempt, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { SelectIsRecheckEnabled, SelectRowViews } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelRows';
import type { ToolStatusLayeredPanelActionContext } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';

// 이 PC에서 도구를 다시 찾은 뒤에, 도구마다 지금 모습을 받아 기록한다.
// 창이 열릴 때 Controller가 부르고, 다시 확인 버튼이 부른다. 받는 중 표시와 받은 목록으로 줄의 모양도 함께 기록한다.
export class InspectToolsAction extends Action<void, void, ToolStatusLayeredPanelActionContext>
{
    protected async Run(Input: void, Context: ToolStatusLayeredPanelActionContext): Promise<ActionResult<void>>
    {
        Context.UIStateEdit.ToolStatusActionSection.SetRecheckBusy(true);
        this.ShowRows(Context);

        // 받는 중이라는 표시를 먼저 열었으므로, 받기가 던져도 그 표시를 닫는다.
        const Rows = await Attempt(() => RemoteManagerOf('ToolReadinessManager').Inspect());

        if (Rows.Ok === false)
        {
            // 받지 못했으면 받아 둔 목록을 그대로 둔다. 처음이면 빈 목록으로 보인다.
            if (Context.GetState().ToolStatusListSection.Tool.Rows == null)
            {
                Context.UIStateEdit.ToolStatusListSection.SetRows([]);
            }

            Context.UIStateEdit.ToolStatusActionSection.SetRecheckBusy(false);
            this.ShowRows(Context);
            return Rows;
        }

        Context.UIStateEdit.ToolStatusListSection.SetRows(Rows.Value);
        Context.UIStateEdit.ToolStatusActionSection.SetRecheckBusy(false);
        this.ShowRows(Context);
        return Success();
    }

    // 바꾼 상태로 줄의 모양과 다시 확인 버튼의 켜짐을 정해 기록한다. 계산은 보조 파일(Rows)에 있다.
    private ShowRows(Context: ToolStatusLayeredPanelActionContext): void
    {
        const Current = Context.GetState();

        Context.UIStateEdit.ToolStatusListSection.SetRowViews(SelectRowViews(Current));
        Context.UIStateEdit.ToolStatusActionSection.SetRecheckEnabled(SelectIsRecheckEnabled(Current));
    }
}
