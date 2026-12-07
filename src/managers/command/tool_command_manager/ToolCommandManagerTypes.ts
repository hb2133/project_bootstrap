import type { ToolId } from '@/define/ToolTypes';

// ToolCommandManager가 내놓는 자료형.

// 도구 확인과 설치의 답.
export interface ToolReport
{
    // 필요한 도구가 모두 준비됐는지.
    IsReady: boolean;
    Tools: Array<{
        Id: ToolId;
        Name: string;
        IsReady: boolean;
        // 준비되지 않은 까닭. 준비됐으면 null.
        Issue: string | null;
        DownloadUrl: string;
    }>;
    // 없는 도구 가운데 이 앱이 설치할 수 있는 것이 있을 때, 같은 설정으로 설치하는 명령.
    InstallCommand: string | null;
}

// 도구 상태 보기와 지우기의 답. 만들 프로젝트와 무관하게, 도구마다 이 PC에서의 지금 모습.
export interface ToolStatusReport
{
    Tools: Array<{
        Id: ToolId;
        Name: string;
        // ready: 명령이 답함, missing: 없음, unanswered: 찾았는데 답하지 않음, unlisted: 설치돼 있지만 PATH에 없음.
        Presence: 'ready' | 'missing' | 'unanswered' | 'unlisted';
        Version: string | null;
        Location: string | null;
        // 이 앱이 설치해 둔 것이 있는지. 이것만 Tool.Reset으로 지울 수 있다.
        IsInstalledHere: boolean;
    }>;
}
