import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Attempt, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

// 설정 화면을 준비한다: 도구를 미리 찾아 두게 하고, 생성 엔진의 타입 · 애드온 목록을 불러와 기록한다. 위치 칸이 비어 있으면 목록의 기본 위치로 채운다.
// 화면이 열릴 때 Controller가 한 번 부른다. 목록을 불러오지 못했을 때 무엇으로 대신할지는 Controller가 정한다.
export class PrepareSetupAction extends Action<void, void, BootstrapBasePanelActionContext>
{
    protected async Run(Input: void, Context: BootstrapBasePanelActionContext): Promise<ActionResult<void>>
    {
        this.PrepareTools();

        const Catalog = await RemoteManagerOf('CatalogManager').Load();

        Context.UIStateEdit.Panel.SetCatalog(Catalog);

        // 목록을 기다리는 사이에 사용자가 위치를 적었으면 그대로 둔다.
        if (Context.GetState().ProjectFieldsSection.TargetPath.Value === '')
        {
            Context.UIStateEdit.ProjectFieldsSection.SetTargetPath(Catalog.DefaultTargetPath);
        }

        return Success();
    }

    // 미리 찾기는 기다리지 않는다. 그 뒤에 타입을 고르면 찾아 둔 것으로 바로 판단한다.
    // 실패해도 화면은 그대로 쓴다. 처음 도구를 확인할 때 다시 찾는다.
    private PrepareTools(): void
    {
        void Attempt(() => RemoteManagerOf('ToolReadinessManager').Prepare());
    }
}
