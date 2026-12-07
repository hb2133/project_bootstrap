// AddonManager가 내놓는 자료형.

// 추가 기능을 넣은 결과.
export interface AddonScaffoldResult
{
    Roots: string[];
    SetupCommands: string[][];
}

// 설정 파일에서 옵션을 뺀 결과.
export interface DisabledOptionsResult
{
    Content: string;
    // 실제로 뺀 옵션. 원래 없던 옵션은 들어가지 않는다.
    Removed: string[];
}
