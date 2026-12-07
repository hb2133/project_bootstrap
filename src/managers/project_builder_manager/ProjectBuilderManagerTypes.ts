import type { AddonScaffoldResult } from '@/managers/addon_manager/AddonManagerTypes';

// ProjectBuilderManager가 내놓는 자료형. 프로젝트를 만든 단계들이 한 일이고, GenerationManager가 결과 요약을 쓰는 데 쓴다.
export interface ProjectBuildSummary
{
    // 2번 단계가 만든 표준 폴더.
    StandardDirectories: string[];
    // 2번 단계가 만든 타입별 폴더.
    ScaffoldDirectories: string[];
    // 4번 단계에서 합친 애드온 폴더와 실행한 애드온 초기화 명령.
    Addons: AddonScaffoldResult;
    // 1번 단계에서 실행한 프레임워크 초기화 명령. 초기화를 하지 않았으면 null.
    InitCommand: string[] | null;
    // 7번 단계에서 통과한 검증 명령. 타입의 것이 먼저, 애드온의 것이 그 다음이다. 실패한 검증은 경고(GenerationContext.Warn)로 남는다.
    VerifyCommands: string[][];
}
