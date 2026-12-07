import { Strings } from '@/core/localization/Strings';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';
import { ConfirmLayeredPanelId } from '@/panels/layered/ConfirmLayeredPanel/ConfirmLayeredPanelInterface';
import type { ToolResetConfirmRequest } from '@/panels/layered/ToolStatusLayeredPanel/ToolStatusLayeredPanelInterface';

// 도구 상태 창에서 도구를 지우기 전에 확인 창을 하나 더 띄운다. 사용자가 확인했는지를 돌려준다.
// 도구 상태 창이 이 화면에 요청한다 (그 창의 Bindings.OnRequestResetConfirm).
export class ConfirmToolResetAction extends Action<ToolResetConfirmRequest, boolean, BootstrapBasePanelActionContext>
{
    protected async Run(Input: ToolResetConfirmRequest, Context: BootstrapBasePanelActionContext): Promise<ActionResult<boolean>>
    {
        // 확인 창은 한 번에 하나다. 이미 떠 있으면 지우지 않기로 한 것으로 답한다.
        if (Context.GetState().LayeredStack.some((Entry) => Entry.PanelId === ConfirmLayeredPanelId))
        {
            return Success(false);
        }

        // 제목에 도구 이름, 그 아래 지울 폴더, PATH에서 빼는 폴더 한 줄.
        const Confirmed = await Context.Screen.Confirm({
            Title: Strings.ToolStatus.ConfirmTitle(Input.ToolName),
            Path: Input.InstallFolder,
            Rows: [
                { Label: Strings.ToolStatus.ConfirmPathLabel, Value: Input.PathFolder },
            ],
            ConfirmLabel: Strings.ToolStatus.ConfirmAction,
            CancelLabel: Strings.Confirm.Cancel,
        });

        return Success(Confirmed);
    }
}
