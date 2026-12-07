import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { GenerationMessage } from '@/define/MessageTypes';
import type { BootstrapRequest, BootstrapStartResult } from '@/managers/process_bridge/generation_run_manager/GenerationRunManagerTypes';
import { RemoteManagerOf } from '@/managers/process_bridge/ProcessBridgeRemote';
import { Action, Attempt, Fail, Success } from '@/panels/Action';
import type { ActionResult } from '@/panels/ActionTypes';
import { AppendLogEntries, BuildLogEntry, BuildRunSteps, FailCurrentStep } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelRun';
import { BuildBootstrapRequest, BuildCommandPreview, SelectProjectRoot } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import type { BootstrapBasePanelProblem } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelActionContext } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelUIState';

export interface StartGenerationInput
{
    IsDryRun: boolean;
}

// 지금 설정으로 생성 엔진을 실행한다. 진행 상황은 run event로 따로 들어온다 (구독 Controller).
// 만들기와 미리 실행의 마지막 단계다. 부르는 곳이 확인(PrepareCreate, PrepareDryRun)의 Success(true)를 받은 뒤에 부르고, 이어서 실행 상태를 보인다 (ShowRunStateAction).
export class StartGenerationAction extends Action<StartGenerationInput, void, BootstrapBasePanelActionContext, BootstrapBasePanelProblem>
{
    protected async Run(
        Input: StartGenerationInput,
        Context: BootstrapBasePanelActionContext,
    ): Promise<ActionResult<void, BootstrapBasePanelProblem>>
    {
        const Current = Context.GetState();
        const Edit = Context.UIStateEdit;

        // 이미 실행 중이면 할 일이 없다.
        if (Current.Run.Phase === 'Running')
        {
            return Success();
        }

        const RunId = this.MakeRunId();
        const Request = BuildBootstrapRequest(Current, RunId, Input.IsDryRun);
        const FirstLine = BuildLogEntry(`$ ${BuildCommandPreview(Current, Input.IsDryRun)}`, Date.now());

        // run event가 시작 응답보다 먼저 올 수 있으므로 먼저 실행 중으로 기록한다.
        // 단계 목록은 지금 설정으로 만들고, 로그는 이 실행의 명령 한 줄로 새로 시작한다 (줄의 Key는 이어서 센다). 실행 명령 창은 닫는다.
        Edit.Panel.SetRun({ Phase: 'Running', IsDryRun: Input.IsDryRun, RunId, ProjectRoot: SelectProjectRoot(Current), WarningCount: 0 });
        Edit.RunProgressSection.SetSteps(BuildRunSteps(Current));
        Edit.RunLogSection.SetLog(AppendLogEntries({ ...Current.RunLogSection.Log, Lines: [] }, [FirstLine]));
        Edit.ActionDockSection.SetCommandOpen(false);

        const Started = await this.Start(Request);

        if (Started.IsStarted === false)
        {
            this.RecordStartFailure(Context, RunId, Started.Problem);
            return Fail({ Key: 'NotStarted', Reason: Started.Problem });
        }

        return Success();
    }

    // 시작하지 못한 실행을 실패로 닫는다: 돌던 단계를 실패로 두고, 까닭을 로그에 더한다. 기다리는 사이에 다른 실행이 시작되었으면 기록하지 않는다.
    private RecordStartFailure(Context: BootstrapBasePanelActionContext, RunId: string, Problem: GenerationMessage | null): void
    {
        const Latest = Context.GetState();
        const Edit = Context.UIStateEdit;

        if (Latest.Run.RunId !== RunId)
        {
            return;
        }

        Edit.Panel.SetRun({ ...Latest.Run, Phase: 'Failed' });
        Edit.RunProgressSection.SetSteps(FailCurrentStep(Latest.RunProgressSection.Step.Items));
        Edit.RunLogSection.SetLog(AppendLogEntries(Latest.RunLogSection.Log, [BuildLogEntry(`[launcher] ${this.SayStartFailure(Problem)}`, Date.now(), 'Error')]));
    }

    // run event가 어느 실행의 것인지 가르는 값. 이 화면에서 겹치지만 않으면 된다.
    private MakeRunId(): string
    {
        return `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    // 실행 중으로 먼저 바꿔 두었으므로, 시작 요청이 던져도 시작하지 못한 것으로 받아서 실행을 닫는다.
    private async Start(Request: BootstrapRequest): Promise<BootstrapStartResult>
    {
        const Started = await Attempt(() => RemoteManagerOf('GenerationRunManager').Start(Request));

        if (Started.Ok)
        {
            return Started.Value;
        }

        return { IsStarted: false, Problem: { Key: 'RunCrashed', Detail: Started.Problem.Detail } };
    }

    private SayStartFailure(Problem: GenerationMessage | null): string
    {
        if (Problem == null)
        {
            return Strings.Run.StartFailed;
        }

        return `${Strings.Run.StartFailed} ${SayMessage(Strings.GenerationMessages, Problem)}`;
    }
}
