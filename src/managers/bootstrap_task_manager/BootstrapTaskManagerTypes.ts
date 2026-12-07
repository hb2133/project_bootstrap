import type { CommandRunner } from '@/core/infra/ProcessRunner';
import type { ToolItem, ToolStatusItem } from '@/managers/tool_install_manager/ToolInstallManagerTypes';

// BootstrapTaskManager가 내놓는 자료형. 명령으로 시킨 일(만들기, 도구 확인과 설치, 타입 목록)을 할 때 쓴다.

// 일을 실행하는 환경. BootstrapTaskManager의 OpenEnvironment가 만든다. 테스트는 직접 만들어 넘긴다.
export interface TaskEnvironment
{
    // 템플릿이 있는 폴더.
    EngineRoot: string;
    // 만들 위치를 적지 않았을 때 프로젝트를 만들 위치.
    CurrentDirectory: string;
    // 안내에 보여줄 실행 파일 이름.
    ExecutableName: string;
    Runner: CommandRunner;
    // 진행 상황 한 줄을 내보낸다.
    Write: (Line: string) => void;
}

// 만들 프로젝트의 설정.
export interface ProjectTaskOptions
{
    ProjectType: string;
    ProjectName: string;
    // 적지 않으면 환경의 현재 폴더.
    TargetPath: string | null;
    InitFramework: boolean;
    Git: boolean;
    UseExistingRoot: boolean;
    WxtUiEntry: string;
    Addons: string[];
}

// 도구를 확인하고 설치할 대상: 어느 타입을 어떤 설정으로 만들 것인지.
export interface ToolTaskTarget
{
    ProjectType: string;
    InitFramework: boolean;
    Git: boolean;
    Addons: string[];
}

// 만들기의 결과.
export interface ProjectTaskResult
{
    // 0 성공, 1 실패, 2 쓸 수 없는 값.
    ExitCode: number;
    // 만든(만들려던) 프로젝트 폴더.
    ProjectRoot: string;
    // 생성기가 끝내지 못한 일 하나씩의 글(영어). 만들어진 실행에서만 채운다.
    Warnings: string[];
    // 그 일을 적은 경고 문서(프로젝트 폴더 안의 경로). 경고가 없거나 미리 보기면 null (GenerationManager가 정한다).
    WarningsFile: string | null;
}

// 도구 확인과 설치의 결과.
export interface ToolTaskResult
{
    // 0 모두 준비됨, 1 준비되지 않은 도구가 있거나 설치하지 못함, 2 쓸 수 없는 값.
    ExitCode: number;
    // 필요한 도구의 상태. 값이 틀려서 확인하지 못했으면 비어 있다.
    Items: ToolItem[];
    // 없는 도구 가운데 이 앱이 설치할 수 있는 것이 있을 때, 같은 설정으로 설치하는 명령.
    InstallCommand: string | null;
}

// 도구 상태 보기와 지우기의 결과.
export interface ToolStatusTaskResult
{
    // 0 성공, 1 지우지 못함, 2 쓸 수 없는 값.
    ExitCode: number;
    // 도구마다 지금 모습. 값이 틀려서 아무것도 하지 않았으면 비어 있다.
    Items: ToolStatusItem[];
    // 지우지 못한 까닭 한 줄. 지웠거나 지우기가 아니면 null.
    Problem: string | null;
}

// 타입과 추가 기능의 목록.
export interface TypeListing
{
    ProjectTypes: Array<{ Id: string; Label: string; Addons: string[] }>;
    Addons: Array<{ Id: string; Label: string; Summary: string; ProjectTypes: string[] }>;
}
