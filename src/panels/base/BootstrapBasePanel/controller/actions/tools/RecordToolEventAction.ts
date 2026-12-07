import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolEvent } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

export interface RecordToolEventInput
{
    Event: ToolEvent;
}

// 도구 설치의 진행(도구의 차례, 진행률, 한 일 하나)을 기록한다. 구독 Controller가 이벤트를 받을 때마다 부른다.
// 한 일은 값으로 오므로 여기서 화면의 글로 바꾼다. 설치 중일 때만 기록하고, 설치가 끝난 뒤에 늦게 온 것은 버린다.
// 부른 곳은 이어서 설정을 검사한다 (CheckSetupAction: 도구 안내).
export class RecordToolEventAction extends Action<RecordToolEventInput, void, BootstrapBasePanelActionContext>
{
    protected Run(Input: RecordToolEventInput, Context: BootstrapBasePanelActionContext): ActionResult<void>
    {
        const Event = Input.Event;
        const Install = Context.GetState().ToolNoticeSection.ToolNotice.Install;
        const Edit = Context.UIStateEdit.ToolNoticeSection;

        if (Install.Phase !== 'Installing')
        {
            return Success();
        }

        // 다음 도구로 넘어갔다. 그 도구의 진행률과 마지막 줄은 비운다.
        if (Event.Kind === 'tool-started')
        {
            Edit.SetToolInstall({ ...Install, ToolName: Event.ToolName, Index: Event.Index, Total: Event.Total, Line: '', Ratio: null });
            return Success();
        }

        if (Event.Kind === 'tool-progress')
        {
            Edit.SetToolInstall({ ...Install, Ratio: Event.Ratio });
            return Success();
        }

        Edit.SetToolInstall({ ...Install, Line: SayMessage(Strings.ToolMessages, Event.Message) });
        return Success();
    }
}
