import { DefaultWxtUiEntry } from '@/core/config/RuntimeProfile';
import { OnBeforeAppQuit, ResolveEngineRoot } from '@/core/infra/DesktopApp';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { GenerationMessage } from '@/define/MessageTypes';
import { GenerationRunEventName } from '@/define/ProcessBridgeEventTypes';
import { GenerationManager } from '@/managers/generation_manager/GenerationManager';
import type { GenerationStepId, RunReporter } from '@/managers/generation_manager/GenerationManagerTypes';
import { ManagerType } from '@/managers/ManagerTypes';
import type { ActiveRun, BootstrapRequest, BootstrapStartResult, RunEvent } from '@/managers/process_bridge/generation_run_manager/GenerationRunManagerTypes';
import { ProcessBridgeManager } from '@/managers/process_bridge/ProcessBridgeManager';

// 요청의 모양만 본다. 타입, 이름, 추가 기능이 쓸 수 있는 값인지는 GenerationManager가 본다.
function IsBootstrapRequest(Value: unknown): Value is BootstrapRequest
{
    if (typeof Value !== 'object' || Value === null)
    {
        return false;
    }

    const Candidate = Value as Record<string, unknown>;

    return typeof Candidate.RunId === 'string'
        && typeof Candidate.ProjectType === 'string'
        && typeof Candidate.ProjectName === 'string'
        && typeof Candidate.TargetPath === 'string'
        && typeof Candidate.InitFramework === 'boolean'
        && typeof Candidate.Git === 'boolean'
        && typeof Candidate.UseExistingRoot === 'boolean'
        && typeof Candidate.DryRun === 'boolean'
        && (Candidate.WxtUiEntry == null || typeof Candidate.WxtUiEntry === 'string')
        && Array.isArray(Candidate.Addons)
        && Candidate.Addons.every((Addon) => typeof Addon === 'string');
}

// 화면이 시킨 생성 하나를 들고 있는다. 생성은 GenerationManager가 하고, 진행 상황은 이벤트로 화면에 보낸다.
// 진행과 까닭은 값(GenerationMessage) 그대로 넘긴다. 글로 바꾸는 것은 화면의 Controller가 한다.
// 실행 기록(log/bootstrap.log)만은 여기서 화면의 말(Strings.ts)로 적는다. 화면에서 만든 프로젝트의 기록이기 때문이다.
// 한 번에 하나만 실행한다.
export class GenerationRunManager extends ProcessBridgeManager
{
    public readonly Type = ManagerType.Keeper;
    public readonly Exposed = ['Start', 'Cancel'] as const;

    private CurrentRun: ActiveRun | null = null;
    private IsQuitHooked = false;

    public Start(Request: BootstrapRequest): BootstrapStartResult
    {
        // bridge를 건너온 값은 그대로 믿지 않는다.
        if (IsBootstrapRequest(Request) === false)
        {
            return { IsStarted: false, Problem: { Key: 'BadRequest' } };
        }

        if (this.CurrentRun != null)
        {
            return { IsStarted: false, Problem: { Key: 'AlreadyRunning' } };
        }

        // 앱이 꺼질 때 실행 중인 외부 명령이 남지 않게 한다. 처음 실행할 때 한 번만 건다.
        if (this.IsQuitHooked === false)
        {
            OnBeforeAppQuit(() => this.CancelAll());
            this.IsQuitHooked = true;
        }

        const RunId = Request.RunId;
        const Runner = new ProcessRunner();
        const EmitEvent = (Event: RunEvent) => this.Emit(GenerationRunEventName, Event);
        const EmitStep = (StepId: GenerationStepId, State: 'started' | 'finished') =>
        {
            EmitEvent({ Kind: 'step', RunId, StepId, State, Timestamp: Date.now() });
        };
        const Reporter: RunReporter = {
            Message: (Message: GenerationMessage) => EmitEvent({ Kind: 'message', RunId, Message, Timestamp: Date.now() }),
            Say: (Message: GenerationMessage) => SayMessage(Strings.GenerationMessages, Message),
            StepStarted: (StepId: GenerationStepId) => EmitStep(StepId, 'started'),
            StepFinished: (StepId: GenerationStepId) => EmitStep(StepId, 'finished'),
        };

        this.CurrentRun = { RunId, Runner };

        void GenerationManager.GetInstance().Run({
            EngineRoot: ResolveEngineRoot(),
            Request: {
                ProjectType: Request.ProjectType,
                ProjectName: Request.ProjectName,
                TargetPath: Request.TargetPath,
                UseExistingRoot: Request.UseExistingRoot,
                InitFramework: Request.InitFramework,
                Git: Request.Git,
                DryRun: Request.DryRun,
                WxtUiEntry: Request.WxtUiEntry ?? DefaultWxtUiEntry,
                Addons: Request.Addons,
            },
            Reporter,
            Runner,
        }).then(
            (Result) =>
            {
                this.CurrentRun = null;
                EmitEvent({ Kind: 'exit', RunId, ExitCode: Result.ExitCode, WasCancelled: Result.WasCancelled, WarningCount: Result.Warnings.length, Timestamp: Date.now() });
            },
            (Problem: unknown) =>
            {
                this.CurrentRun = null;
                Reporter.Message({ Key: 'RunCrashed', Detail: Problem instanceof Error ? Problem.message : String(Problem) });
                EmitEvent({ Kind: 'exit', RunId, ExitCode: null, WasCancelled: false, WarningCount: 0, Timestamp: Date.now() });
            },
        );

        return { IsStarted: true, Problem: null };
    }

    public Cancel(RunId: string): void
    {
        if (this.CurrentRun != null && this.CurrentRun.RunId === RunId)
        {
            this.CurrentRun.Runner.Cancel();
        }
    }

    private CancelAll(): void
    {
        if (this.CurrentRun != null)
        {
            this.CurrentRun.Runner.Cancel();
        }
    }
}
