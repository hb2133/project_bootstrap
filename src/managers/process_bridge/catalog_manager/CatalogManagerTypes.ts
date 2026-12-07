// CatalogManager가 내놓는 자료형. 화면이 고를 수 있는 타입과 추가 기능의 목록이다.

// 애드온의 설명 글은 담지 않는다. 화면과 명령이 각자의 표에서 Id로 읽는다.
export interface EngineAddon
{
    Id: string;
    // 애드온의 이름 (제품 이름).
    Label: string;
    ProjectTypes: string[];
    // 만든 뒤 검증 명령을 실행하는 타입. 진행 단계에 "만든 뒤 검증"을 보여줄지 정하는 데 쓴다.
    VerifyProjectTypes: string[];
}

export interface EngineCatalog
{
    EngineRoot: string;
    IsEngineFound: boolean;
    ProjectTypes: string[];
    // 타입 자체가 만든 뒤에 실행하는 검증 명령(예: "npm run lint"). 검증이 없는 타입은 들어 있지 않다.
    VerifyCommandsByType: Record<string, string[]>;
    Addons: EngineAddon[];
    DefaultTargetPath: string;
}
