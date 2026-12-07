import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { SelectMissingTools } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTools';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 준비되지 않은 도구 가운데 첫 도구의 공식 설치 안내 페이지를 기본 브라우저로 연다.
export class OpenToolDownloadAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<void>>
    {
        const FirstMissing = SelectMissingTools(Context.GetState())[0];

        if (FirstMissing != null)
        {
            await RemoteManagerOf('ToolReadinessManager').OpenDownload(FirstMissing.Id);
        }

        return Success();
    }
}
