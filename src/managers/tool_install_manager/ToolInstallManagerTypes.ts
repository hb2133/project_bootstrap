// ToolInstallManager가 내놓는 자료형.
import type { ToolMessage } from '@/define/MessageTypes';
import type { ToolId } from '@/define/ToolTypes';
import type { RequiredTool, ToolInspection, ToolJudgement } from '@/managers/tool_install_manager/tools/RequiredTool';
import type { SemanticVersion } from '@/managers/tool_install_manager/tools/ToolVersionRules';

// 무엇을 만들려는지. 이것에 따라 필요한 도구와 Node.js가 맞춰야 하는 조건이 정해진다.
export interface ToolTarget
{
    ProjectType: string;
    InitFramework: boolean;
    Git: boolean;
    // 고른 추가 기능. 추가 기능이 설치하는 패키지도 Node.js 버전을 요구한다.
    Addons: string[];
}

// 도구 하나를 판단한 결과.
export interface ToolCheckResult
{
    Tool: RequiredTool;
    Judgement: ToolJudgement;
    // 준비되지 않았을 때만 채운다. 이 PC에서 자동으로 설치할 수 있으면 null, 없으면 그 까닭.
    InstallBlockReason: ToolMessage | null;
}

// 도구 하나를 설치하려 한 뒤의 결과.
export interface ToolInstallOutcome
{
    Tool: RequiredTool;
    // 설치한 도구는 설치한 뒤에 다시 점검한 판정. 설치하지 않은 도구는 처음의 판정 그대로다.
    Judgement: ToolJudgement;
    // 자동으로 설치할 수 없어서 설치하지 않았으면 그 까닭. 아니면 null.
    InstallBlockReason: ToolMessage | null;
    // 설치 실행이 실패로 끝났을 때 그 까닭. 실패로 끝났어도 다시 점검해서 준비됐으면 성공이다. 실패가 없었으면 null.
    InstallError: ToolMessage | null;
    // 여전히 준비되지 않았을 때의 직접 설치 안내 (6단계). 준비됐으면 null.
    Guide: ToolMessage | null;
}

// 도구 하나의 지금 모습 (상태 보기). 만들 프로젝트와 무관하다.
export interface ToolInspectionItem
{
    Tool: RequiredTool;
    Inspection: ToolInspection;
}

// 설치하는 동안 밖으로 알리는 것.
export interface ToolInstallListener
{
    // 도구 하나의 설치를 시작한다. Index는 1부터 센다.
    OnToolStarted: (Tool: RequiredTool, Judgement: ToolJudgement, Index: number, Total: number) => void;
    // 설치에서 하는 일 하나. 글로 바꾸는 것은 받는 쪽이 한다.
    OnMessage: (Message: ToolMessage) => void;
    // 진행률(0~1). 알 수 없는 구간에서는 null.
    OnProgress: (Ratio: number | null) => void;
}

// 도구 하나의 상태를 값으로만 담은 것. 명령의 답에 그대로 담긴다.
export interface ToolItem
{
    Id: ToolId;
    Name: string;
    // 화면 안내에 쓰는 짧은 이름.
    ShortName: string;
    Commands: string[];
    DownloadUrl: string;
    MinimumVersion: SemanticVersion | null;
    // 준비되어 있으면 null, 아니면 무엇이 문제인지.
    Issue: string | null;
    // 명령은 있지만 버전이 낮다.
    IsOutdated: boolean;
}

// 도구 하나의 지금 모습을 값으로만 담은 것 (상태 보기). 명령의 답에 그대로 담긴다.
export interface ToolStatusItem
{
    Id: ToolId;
    Name: string;
    ShortName: string;
    // ready: 명령이 답함, missing: 없음, unanswered: 찾았는데 답하지 않음, unlisted: 설치돼 있지만 PATH에 없음.
    Presence: ToolInspection['Presence'];
    Version: string | null;
    Location: string | null;
    // 이 앱이 설치해 둔 것이 있는지.
    IsInstalledHere: boolean;
}

// 패키지가 요구하는 Node.js 범위를 알아 오는 것. 알아내지 못하면 null을 돌려준다.
// 보통은 npm 레지스트리에 묻는다. 테스트는 네트워크를 쓰지 않는 것으로 바꿔 끼운다.
export type NodeRangeSource = (PackageName: string, TimeoutMs: number) => Promise<string | null>;
