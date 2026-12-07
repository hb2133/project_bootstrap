import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';

// ToolReadinessManager가 내놓는 자료형. 화면이 필요한 도구를 확인하고 설치할 때 쓴다.
// 까닭과 진행은 글이 아니라 값(ToolMessage)이다. 화면의 Controller가 Strings.ts의 표로 글로 바꾼다.

// 어떤 설정으로 만들 것인지. 필요한 도구가 이 값으로 정해진다.
export interface ToolCheckRequest
{
    ProjectType: string;
    InitFramework: boolean;
    Git: boolean;
    // 고른 추가 기능. 추가 기능이 설치하는 패키지도 Node.js 버전을 요구한다.
    Addons: string[];
}

// 준비되지 않은 도구 하나.
export interface ToolStatus
{
    Id: ToolId;
    Name: string;
    Issue: ToolMessage;
    IsOutdated: boolean;
    // 이 PC에서 앱이 직접 설치할 수 있는지.
    CanInstall: boolean;
    // 직접 설치할 수 없으면 그 까닭. 설치할 수 있으면 null.
    InstallBlockReason: ToolMessage | null;
}

export interface ToolInstallResult
{
    Succeeded: boolean;
    // 준비되지 않은 채로 남은 도구마다의 안내, 또는 설치를 하지 못한 까닭. 성공이면 빈 목록.
    Problems: ToolMessage[];
}

// 도구 상태 창의 한 줄. 만들 프로젝트와 무관하게, 이 PC에서 그 도구가 어떤지.
export interface ToolStatusRow
{
    Id: ToolId;
    Name: string;
    // ready: 명령이 답함, missing: 없음, unanswered: 찾았는데 답하지 않음, unlisted: 설치돼 있지만 PATH에 없음.
    Presence: 'ready' | 'missing' | 'unanswered' | 'unlisted';
    // 보여 줄 버전 숫자. 모르면 null.
    Version: string | null;
    // 잡힌 실행 파일이나 폴더. 아무 데도 없으면 null.
    Location: string | null;
    // 이 앱이 설치해 둔 것이 있는지.
    IsInstalledHere: boolean;
    // 지울 수 있는지. 이 앱이 설치해 둔 것이 있고 Windows일 때만 된다.
    CanReset: boolean;
    // 지우면 없어지는 폴더와, 사용자 PATH에서 빠지는 폴더.
    InstallFolder: string | null;
    PathFolder: string | null;
}

export interface ToolResetResult
{
    Succeeded: boolean;
    // 지우지 못한 까닭. 성공이면 null.
    Problem: ToolMessage | null;
}

// 여러 도구를 차례로 설치할 때, 다음 도구의 설치를 시작했다.
export interface ToolStartedEvent
{
    Kind: 'tool-started';
    ToolName: string;
    Index: number;
    Total: number;
}

// 설치에서 한 일 하나 (받기, 압축 풀기 같은 단계와 실행한 명령의 출력).
export interface ToolMessageEvent
{
    Kind: 'tool-message';
    Message: ToolMessage;
}

// 설치 진행률(0~1). 진행률을 알 수 없는 구간에서는 null.
export interface ToolProgressEvent
{
    Kind: 'tool-progress';
    Ratio: number | null;
}

export type ToolEvent = ToolStartedEvent | ToolMessageEvent | ToolProgressEvent;
