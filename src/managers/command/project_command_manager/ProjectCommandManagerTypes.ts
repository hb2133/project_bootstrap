// ProjectCommandManager가 내놓는 자료형.

// 만들기와 미리 보기의 답.
export interface ProjectCreated
{
    // 만든 프로젝트 폴더. 미리 보기면 만들어졌을 자리다.
    ProjectRoot: string;
    IsPreview: boolean;
    // 생성기가 끝내지 못한 일 하나씩의 글. 만든 프로젝트의 에이전트가 경고 문서(WarningsFile)를 보고 처리한다.
    Warnings: string[];
    WarningsFile: string | null;
}
