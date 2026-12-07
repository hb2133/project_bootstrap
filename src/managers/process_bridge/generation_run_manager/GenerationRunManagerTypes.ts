import type { ProcessRunner } from '@/core/infra/ProcessRunner';
import type { GenerationMessage } from '@/define/MessageTypes';
import type { GenerationStepId } from '@/managers/generation_manager/GenerationManagerTypes';

// GenerationRunManager가 내놓는 자료형. 화면이 생성을 시키고 진행 상황을 받을 때 쓴다.
// 진행과 까닭은 글이 아니라 값(GenerationMessage)이다. 화면의 Controller가 Strings.ts의 표로 글로 바꾼다.

export interface BootstrapRequest
{
    RunId: string;
    ProjectType: string;
    ProjectName: string;
    TargetPath: string;
    InitFramework: boolean;
    Git: boolean;
    UseExistingRoot: boolean;
    WxtUiEntry: string | null;
    Addons: string[];
    DryRun: boolean;
}

export interface BootstrapStartResult
{
    IsStarted: boolean;
    // 시작하지 못한 까닭. 시작했으면 null.
    Problem: GenerationMessage | null;
}

// 엔진이 알린 일 하나 (엔진의 진행, 외부 명령의 출력 한 줄).
export interface RunMessageEvent
{
    Kind: 'message';
    RunId: string;
    Message: GenerationMessage;
    Timestamp: number;
}

// 매니저가 알려주는 단계의 시작과 끝.
export interface RunStepEvent
{
    Kind: 'step';
    RunId: string;
    StepId: GenerationStepId;
    State: 'started' | 'finished';
    Timestamp: number;
}

export interface RunExitEvent
{
    Kind: 'exit';
    RunId: string;
    ExitCode: number | null;
    WasCancelled: boolean;
    // 생성기가 끝내지 못한 일(경고)의 수. 만들어진 실행에서만 0보다 크다.
    WarningCount: number;
    Timestamp: number;
}

export type RunEvent = RunMessageEvent | RunStepEvent | RunExitEvent;

// 실행 중인 생성 하나. Manager가 들고 있는 상태의 모양이다.
export type ActiveRun = {
    RunId: string;
    Runner: ProcessRunner;
};
