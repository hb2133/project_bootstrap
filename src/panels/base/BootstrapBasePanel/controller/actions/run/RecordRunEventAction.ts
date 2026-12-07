import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { RunEvent } from '@/managers/process_bridge/generation_run_manager/GenerationRunManagerTypes';
import { Action, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import {
    AppendLogEntries,
    ApplyStepChange,
    BuildLogEntry,
    ClassifyRunMessage,
    SelectExitedRun,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelRun';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

export interface RecordRunEventInput
{
    Event: RunEvent;
}

// 생성 엔진이 알린 진행(출력 한 줄, 단계의 시작과 끝, 종료)을 기록한다. 구독 Controller가 이벤트를 받을 때마다 부른다.
// 엔진이 알린 일은 값으로 오므로 여기서 화면의 글로 바꾸고, 보일 시각과 종류를 붙인다. 여러 줄인 알림은 줄마다 나눠 기록한다.
// 단계의 변화와 실행의 끝은 바뀐 단계 목록과 끝난 모양(성공, 실패, 취소)을 여기서 정해서 기록한다.
// 다른 실행의 것은 버리고, 단계와 끝은 실행 중일 때만 기록한다 (이미 끝난 실행에 늦게 온 것). 부른 곳은 이어서 실행 상태를 보인다 (ShowRunStateAction).
export class RecordRunEventAction extends Action<RecordRunEventInput, void, BootstrapBasePanelActionContext>
{
    protected Run(Input: RecordRunEventInput, Context: BootstrapBasePanelActionContext): ActionResult<void>
    {
        const Event = Input.Event;
        const Current = Context.GetState();
        const Edit = Context.UIStateEdit;

        if (Event.RunId !== Current.Run.RunId)
        {
            return Success();
        }

        if (Event.Kind === 'message')
        {
            const Kind = ClassifyRunMessage(Event.Message);
            const Entries = SayMessage(Strings.GenerationMessages, Event.Message).split('\n').map((Text) => BuildLogEntry(Text, Event.Timestamp, Kind));

            Edit.RunLogSection.SetLog(AppendLogEntries(Current.RunLogSection.Log, Entries));
            return Success();
        }

        if (Current.Run.Phase !== 'Running')
        {
            return Success();
        }

        if (Event.Kind === 'step')
        {
            Edit.RunProgressSection.SetSteps(ApplyStepChange(Current.RunProgressSection.Step.Items, Event.StepId, Event.State === 'finished'));
            return Success();
        }

        const Exited = SelectExitedRun(Current.RunProgressSection.Step.Items, Event.ExitCode, Event.WasCancelled);

        Edit.Panel.SetRun({ ...Current.Run, Phase: Exited.Phase, WarningCount: Event.WarningCount });
        Edit.RunProgressSection.SetSteps(Exited.Steps);
        return Success();
    }
}
