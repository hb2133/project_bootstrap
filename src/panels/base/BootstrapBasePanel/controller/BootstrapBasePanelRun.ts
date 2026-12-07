import { Strings } from '@/core/localization/Strings';
import type { GenerationMessage } from '@/define/MessageTypes';
import type { GenerationStepId } from '@/managers/generation_manager/GenerationManagerTypes';
import { SelectCompatibleAddons, SelectTypeOption } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelSetup';
import type {
    DockMode,
    LogEntry,
    LogLine,
    LogLineKind,
    PanelViewMode,
    RunPhase,
    ProgressView,
    RunHeadView,
    RunStep,
    RunStepState,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';
import type { BootstrapBasePanelState } from '@/panels/base/BootstrapBasePanel/controller/state/BootstrapBasePanelState';
import type { RunLogSectionState } from '@/panels/base/BootstrapBasePanel/controller/state/RunLogSectionState';

// 메인 Controller의 보조 파일: 실행.
// 실행할 단계 목록, 단계의 변화와 실행이 끝난 모양, 로그 줄, 실행 화면에 보여줄 진행 정도와 머리말을 여기서 계산한다. Action이 불러 그 결과를 기록한다.

// 외부 명령의 출력에서 오류로 보이는 줄. 엔진이 알린 일은 글이 아니라 알림의 Key로 가린다 (ClassifyRunMessage).
const ErrorLinePattern = /(^|\s)(error|ERR!|Traceback)|✖/i;

// 로그에 들일 줄의 수. 넘으면 오래된 줄부터 버린다.
const MaxLogLines = 5000;

function FormatTime(Timestamp: number): string
{
    const Value = new Date(Timestamp);
    const Pad = (Part: number) => String(Part).padStart(2, '0');

    return `${Pad(Value.getHours())}:${Pad(Value.getMinutes())}:${Pad(Value.getSeconds())}`;
}

function ClassifyLine(Text: string): LogLineKind
{
    if (Text.startsWith('$ '))
    {
        return 'Command';
    }

    return ErrorLinePattern.test(Text) ? 'Error' : 'Normal';
}

// 엔진이 알린 일의 줄 종류. 외부 명령의 출력은 null이다 (글로 가린다).
export function ClassifyRunMessage(Message: GenerationMessage): LogLineKind | null
{
    let Inner = Message;

    if (Inner.Key === 'BootstrapLine')
    {
        Inner = Inner.Line;
    }

    if (Inner.Key === 'Output')
    {
        return null;
    }

    if (Inner.Key === 'Finished')
    {
        return 'Success';
    }

    if (Inner.Key.startsWith('Failed') || Inner.Key === 'RunCrashed')
    {
        return 'Error';
    }

    // 생성기가 끝내지 못한 일. 생성은 계속되고, 끝에 경고 문서로 모인다.
    if (Inner.Key === 'VerifyFailed' || Inner.Key === 'EditSkipped')
    {
        return 'Warning';
    }

    return 'Normal';
}

// 로그에 더할 줄을 만든다: 보일 시각과 종류. 종류를 모르면(외부 명령의 출력) 글로 가린다. 줄을 기록하는 Action이 부른다.
export function BuildLogEntry(Text: string, Timestamp: number, Kind: LogLineKind | null = null): LogEntry
{
    let LineKind = Kind;

    if (LineKind == null)
    {
        LineKind = ClassifyLine(Text);
    }

    return { Time: FormatTime(Timestamp), Text, Kind: LineKind };
}

// 로그에 줄을 더한 다음 로그. 줄마다 Key를 매기고, 너무 많으면 오래된 줄을 버린다. 줄을 기록하는 Action이 불러 그 결과를 기록한다.
export function AppendLogEntries(Log: RunLogSectionState['Log'], Entries: LogEntry[]): RunLogSectionState['Log']
{
    const Added = Entries.map((Entry, Index): LogLine => ({ Key: Log.NextKey + Index, ...Entry }));
    const Lines = [...Log.Lines, ...Added];

    return { Lines: Lines.slice(Math.max(Lines.length - MaxLogLines, 0)), NextKey: Log.NextKey + Entries.length };
}

// 매니저가 알려준 단계의 시작과 끝을 단계 목록에 반영한다.
export function ApplyStepChange(Steps: RunStep[], StepId: GenerationStepId, IsFinished: boolean): RunStep[]
{
    return Steps.map((Step): RunStep =>
        (Step.Id === StepId ? { ...Step, State: IsFinished ? 'Done' : 'Running' } : Step));
}

export function MarkAllSteps(Steps: RunStep[], State: RunStepState): RunStep[]
{
    return Steps.map((Step): RunStep => ({ ...Step, State }));
}

// 진행 중이던 단계만 실패로 표시한다. 어떤 단계도 시작하기 전에 멈췄다면 단계를 지목하지 않는다.
export function FailCurrentStep(Steps: RunStep[]): RunStep[]
{
    return Steps.map((Step): RunStep => (Step.State === 'Running' ? { ...Step, State: 'Failed' } : Step));
}

export function BuildRunSteps(State: BootstrapBasePanelState): RunStep[]
{
    const TypeOption = SelectTypeOption(State);
    const Options = State.OptionsSection;
    const Steps: RunStep[] = [];

    if (TypeOption == null)
    {
        return Steps;
    }

    if (Options.InitFramework.IsOn)
    {
        Steps.push({ Id: 'Framework', Title: Strings.Steps.Framework, Detail: Strings.Steps.FrameworkDetail(TypeOption.InitTool), State: 'Todo' });
    }

    Steps.push({ Id: 'Scaffold', Title: Strings.Steps.Scaffold, Detail: Strings.Steps.ScaffoldDetail(TypeOption.SourceRoot), State: 'Todo' });

    const PickedAddons = SelectCompatibleAddons(State).filter((Addon) => Options.Addon.IsOn[Addon.Id] === true);

    if (PickedAddons.length > 0)
    {
        Steps.push({ Id: 'Addons', Title: Strings.Steps.Addons, Detail: PickedAddons.map((Addon) => Addon.Label).join(', '), State: 'Todo' });
    }

    Steps.push({ Id: 'Documents', Title: Strings.Steps.Documents, Detail: Strings.Steps.DocumentsDetail, State: 'Todo' });

    if (Options.Git.IsOn)
    {
        Steps.push({ Id: 'Git', Title: Strings.Steps.Git, Detail: Strings.Steps.GitDetail, State: 'Todo' });
    }

    // 검증 명령은 프레임워크를 초기화한 프로젝트에서만 실행된다.
    // 타입 자체의 검증은 starter를 정리했을 때(기존 폴더에 추가하지 않을 때)만 실행된다.
    const VerifyDetails = [
        ...(Options.InitFramework.IsOn && State.ProjectFieldsSection.Reuse.IsOn === false ? State.Catalog?.VerifyCommandsByType[TypeOption.Id] ?? [] : []),
        ...(Options.InitFramework.IsOn
            ? PickedAddons.filter((Addon) => Addon.VerifyProjectTypes.includes(TypeOption.Id)).map((Addon) => Addon.Label)
            : []),
    ];

    if (VerifyDetails.length > 0)
    {
        Steps.push({ Id: 'Verify', Title: Strings.Steps.Verify, Detail: VerifyDetails.join(', '), State: 'Todo' });
    }

    return Steps;
}

export function SelectDockMode(State: BootstrapBasePanelState): DockMode
{
    const Run = State.Run;

    if (Run.Phase === 'Idle')
    {
        return 'Setup';
    }

    if (Run.Phase === 'Succeeded')
    {
        return Run.IsDryRun ? 'DrySucceeded' : 'Succeeded';
    }

    return Run.Phase;
}

// 실행이 끝났을 때의 단계(Phase)와 단계 목록. 취소면 돌던 단계를 처음으로 되돌리고, 성공이면 모두 끝냄, 실패면 돌던 단계를 실패로 둔다.
// 엔진이 알린 끝을 기록하는 Action이 부른다.
export function SelectExitedRun(Steps: RunStep[], ExitCode: number | null, WasCancelled: boolean): { Phase: RunPhase; Steps: RunStep[] }
{
    if (WasCancelled)
    {
        return { Phase: 'Cancelled', Steps: Steps.map((Step): RunStep => (Step.State === 'Running' ? { ...Step, State: 'Todo' } : Step)) };
    }

    if (ExitCode === 0)
    {
        return { Phase: 'Succeeded', Steps: MarkAllSteps(Steps, 'Done') };
    }

    return { Phase: 'Failed', Steps: FailCurrentStep(Steps) };
}

export function SelectProgress(State: BootstrapBasePanelState): { Current: number; Total: number; Ratio: number }
{
    const Steps = State.RunProgressSection.Step.Items;
    const Total = Steps.length;
    const Done = Steps.filter((Step) => Step.State === 'Done').length;

    return {
        Current: Math.min(Done + 1, Math.max(Total, 1)),
        Total,
        Ratio: Total === 0 ? 0 : Done / Total,
    };
}

// 진행 표시의 글("3/7단계")과 막대 길이(0~100).
export function SelectProgressView(State: BootstrapBasePanelState): ProgressView
{
    const Progress = SelectProgress(State);

    return { Label: Strings.Dock.StepProgress(Progress.Current, Progress.Total), Percent: Math.round(Progress.Ratio * 100) };
}

// 실행하고 있지 않으면 설정 화면, 실행 중이거나 마친 실행이 있으면 실행 화면이다.
export function SelectViewMode(State: BootstrapBasePanelState): PanelViewMode
{
    return State.Run.Phase === 'Idle' ? 'Setup' : 'Run';
}

export function SelectRunHead(State: BootstrapBasePanelState): RunHeadView
{
    const Run = State.Run;

    if (Run.Phase === 'Succeeded' && Run.IsDryRun)
    {
        return { Tone: 'Info', Title: Strings.Run.TitleDrySucceeded, Subtitle: Strings.Run.SubDrySucceeded, IsSubtitlePath: false, Note: null };
    }

    if (Run.Phase === 'Succeeded' && Run.WarningCount > 0)
    {
        return { Tone: 'Warning', Title: Strings.Run.TitleSucceededWithWarnings(Run.WarningCount), Subtitle: Run.ProjectRoot, IsSubtitlePath: true, Note: Strings.Run.WarningsNote };
    }

    if (Run.Phase === 'Succeeded')
    {
        return { Tone: 'Success', Title: Strings.Run.TitleSucceeded, Subtitle: Run.ProjectRoot, IsSubtitlePath: true, Note: null };
    }

    if (Run.Phase === 'Failed')
    {
        const FailedStep = State.RunProgressSection.Step.Items.find((Step) => Step.State === 'Failed');

        // 검증은 맨 마지막 단계라서, 여기서 실패했다면 프로젝트 자체는 만들어져 있다.
        if (FailedStep != null && FailedStep.Id === 'Verify')
        {
            return {
                Tone: 'Error',
                Title: Strings.Run.TitleVerifyFailed,
                Subtitle: Strings.Run.SubVerifyFailed,
                IsSubtitlePath: false,
                Note: Strings.Run.FailureNote,
            };
        }

        return {
            Tone: 'Error',
            Title: Strings.Run.TitleFailed,
            Subtitle: FailedStep == null ? Strings.Run.SubFailed : Strings.Run.SubFailedAt(FailedStep.Title),
            IsSubtitlePath: false,
            Note: Strings.Run.FailureNote,
        };
    }

    if (Run.Phase === 'Cancelled')
    {
        return { Tone: 'Info', Title: Strings.Run.TitleCancelled, Subtitle: Strings.Run.SubCancelled, IsSubtitlePath: false, Note: null };
    }

    return {
        Tone: 'Running',
        Title: Run.IsDryRun ? Strings.Run.TitleDryRunning : Strings.Run.TitleRunning,
        Subtitle: Run.ProjectRoot,
        IsSubtitlePath: true,
        Note: null,
    };
}
