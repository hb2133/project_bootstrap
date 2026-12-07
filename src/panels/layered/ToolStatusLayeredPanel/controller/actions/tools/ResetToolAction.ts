import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolId } from '@/define/ToolTypes';
import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import type { ToolResetResult } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import { Action, Attempt, Fail, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { SelectIsRecheckEnabled, SelectRowViews } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelRows';
import type {
    ToolStatusLayeredPanelProblem,
    ToolStatusMessage,
} from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelTypes';
import type { ToolStatusLayeredPanelActionContext } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelUIState';

export interface ResetToolInput
{
    ToolId: ToolId;
}

// 이 앱이 설치해 둔 도구 하나를 지운다: 이 창을 연 BasePanel에 확인을 받고, 지우고, 결과를 알리고, 목록을 다시 받는다.
// 지우는 동안과 끝난 뒤의 줄 모양(돌아가는 표시, 꺼진 버튼)도 그때그때 함께 기록한다.
export class ResetToolAction extends Action<ResetToolInput, void, ToolStatusLayeredPanelActionContext, ToolStatusLayeredPanelProblem>
{
    protected async Run(
        Input: ResetToolInput,
        Context: ToolStatusLayeredPanelActionContext,
    ): Promise<ActionResult<void, ToolStatusLayeredPanelProblem>>
    {
        const Current = Context.GetState();
        const List = Current.ToolStatusListSection;
        const Row = (List.Tool.Rows ?? []).find((Item) => Item.Id === Input.ToolId);

        // 이 도구를 이미 지우는 중이다. 할 일이 없다.
        if (List.Reset.ResettingId === Input.ToolId)
        {
            return Success();
        }

        // 지울 수 없는 줄이거나 다른 도구를 지우는 중이다 (지우기 버튼이 없거나 꺼져 있다).
        if (Row == null || Row.CanReset === false || List.Reset.ResettingId != null || Row.InstallFolder == null || Row.PathFolder == null)
        {
            return Fail({ Key: 'NotResettable' });
        }

        const IsConfirmed = await Context.Screen.ConfirmReset({ ToolName: Row.Name, InstallFolder: Row.InstallFolder, PathFolder: Row.PathFolder });

        // 확인 창에서 취소했다. 사용자가 하지 않기로 고른 것이다.
        if (IsConfirmed === false)
        {
            return Success();
        }

        // 지우기를 시작하면 앞의 알림은 지운다.
        Context.UIStateEdit.ToolStatusListSection.SetResetting(Row.Id);
        Context.UIStateEdit.ToolStatusListSection.SetMessage(null);
        this.ShowRows(Context);

        const Result = await this.Reset(Row.Id);

        // 창이 닫혔어도 BasePanel의 도구 안내는 새로 판단해야 한다.
        Context.Screen.NotifyToolsChanged();
        // 결과를 먼저 알리고, 받는 중 표시를 연 채로 지운 뒤의 목록을 다시 받는다. 지우지 못했어도 일부가 지워졌을 수 있어서 늘 다시 받는다.
        Context.UIStateEdit.ToolStatusListSection.SetResetting(null);
        Context.UIStateEdit.ToolStatusListSection.SetMessage(this.Describe(Row.Name, Result));
        Context.UIStateEdit.ToolStatusActionSection.SetRecheckBusy(true);
        this.ShowRows(Context);
        await this.ReloadRows(Context);
        Context.UIStateEdit.ToolStatusActionSection.SetRecheckBusy(false);
        this.ShowRows(Context);

        if (Result.Succeeded === false)
        {
            return Fail({ Key: 'NotReset', Reason: Result.Problem });
        }

        return Success();
    }

    // 받지 못하면 받아 둔 목록이 그대로 남는다.
    private async ReloadRows(Context: ToolStatusLayeredPanelActionContext): Promise<void>
    {
        const Rows = await Attempt(() => RemoteManagerOf('ToolReadinessManager').Inspect());

        if (Rows.Ok)
        {
            Context.UIStateEdit.ToolStatusListSection.SetRows(Rows.Value);
        }
    }

    // 지우는 중이라는 표시를 먼저 열었으므로, 지우기가 던져도 지우지 못한 것으로 받아서 그 표시를 닫는다.
    private async Reset(Id: ToolId): Promise<ToolResetResult>
    {
        const Reset = await Attempt(() => RemoteManagerOf('ToolReadinessManager').Reset(Id));

        if (Reset.Ok)
        {
            return Reset.Value;
        }

        return { Succeeded: false, Problem: Reset.Problem };
    }

    private Describe(ToolName: string, Result: ToolResetResult): ToolStatusMessage
    {
        if (Result.Succeeded)
        {
            return { Text: Strings.ToolStatus.ResetDone(ToolName), Tone: 'ok' };
        }

        let Reason = '';

        if (Result.Problem != null)
        {
            Reason = SayMessage(Strings.ToolMessages, Result.Problem);
        }

        return { Text: Strings.ToolStatus.ResetFailed(Reason), Tone: 'error' };
    }

    // 바꾼 상태로 줄의 모양과 다시 확인 버튼의 켜짐을 정해 기록한다. 계산은 보조 파일(Rows)에 있다.
    private ShowRows(Context: ToolStatusLayeredPanelActionContext): void
    {
        const Current = Context.GetState();

        Context.UIStateEdit.ToolStatusListSection.SetRowViews(SelectRowViews(Current));
        Context.UIStateEdit.ToolStatusActionSection.SetRecheckEnabled(SelectIsRecheckEnabled(Current));
    }
}
