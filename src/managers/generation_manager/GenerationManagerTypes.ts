import type { CommandRunner } from '@/core/infra/ProcessRunner';
import type { GenerationMessage, GenerationWarning } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';

// GenerationManager가 내놓는 자료형. 생성을 시키는 쪽(화면의 실행, 명령)과 생성의 단계를 맡는 Manager들이 쓴다.

// 화면과 CLI가 함께 쓰는 진행 단계 이름.
export type GenerationStepId = 'Framework' | 'Scaffold' | 'Addons' | 'Documents' | 'Git' | 'Verify';

export interface GenerationRequest
{
    ProjectType: string;
    ProjectName: string;
    TargetPath: string;
    UseExistingRoot: boolean;
    InitFramework: boolean;
    Git: boolean;
    DryRun: boolean;
    WxtUiEntry: string;
    Addons: string[];
}

// 실행 결과를 받는 쪽(앱 화면, CLI 터미널)이 구현한다. 생성 쪽은 값을 넘기고, 글로 바꾸는 것은 받는 쪽이 한다.
export interface RunReporter
{
    // 일 하나를 알린다.
    Message(Message: GenerationMessage): void;
    // 일 하나를 받는 쪽의 글로 바꿔 돌려준다. 실행 기록(log/bootstrap.log)을 적을 때 쓴다. 그래서 기록은 실행한 쪽의 말로 남는다.
    Say(Message: GenerationMessage): string;
    StepStarted(StepId: GenerationStepId): void;
    StepFinished(StepId: GenerationStepId): void;
}

// GenerationManager가 만들어 각 매니저에 넘겨주는 실행 문맥.
// 타입과 애드온의 데이터는 여기에 싣지 않는다. 필요한 매니저가 EngineRoot로 데이터 Manager(managers/data)에서 찾는다.
export interface GenerationContext
{
    EngineRoot: string;
    Request: GenerationRequest;
    ProjectRoot: string;
    Runner: CommandRunner;
    // 엔진이 한 일 하나를 알리고 실행 기록에 남긴다. 받는 쪽이 "[bootstrap] ..." 꼴로 보인다.
    Log: (Message: GenerationMessage) => void;
    // 외부 명령 출력처럼 가공하지 않는 줄을 내보낸다. 실행 기록에는 남기지 않는다.
    Emit: (Line: string) => void;
    // 끝내지 못한 일 하나를 경고로 남긴다. 생성은 멈추지 않는다. 받는 쪽에 한 줄로 알리고, 끝에 경고 문서와 결과에 모은다.
    Warn: (Warning: GenerationWarning) => void;
}

export interface GenerationRunInput
{
    // config, templates가 있는 폴더.
    EngineRoot: string;
    Request: GenerationRequest;
    Reporter: RunReporter;
    Runner: CommandRunner;
}

export interface GenerationRunResult
{
    // 0 성공, 1 실패, 2 지원하지 않는 프로젝트 타입.
    ExitCode: number;
    WasCancelled: boolean;
    // 필요한 도구가 없어서 멈췄을 때, 없는 도구의 ID. 다른 이유의 실패와 성공에서는 비어 있다.
    MissingToolIds: ToolId[];
    // 생성기가 끝내지 못한 일. 만들어진 실행에서만 채운다 (종료 코드는 0이다).
    Warnings: GenerationWarning[];
    // 그 일을 적은 경고 문서(프로젝트 폴더 안의 경로). 경고가 없거나 만들지 않은 실행(미리 실행)이면 null.
    WarningsFile: string | null;
}

