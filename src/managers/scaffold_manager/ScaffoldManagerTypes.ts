// ScaffoldManager가 내놓는 자료형.

// 시작 파일 하나. 키 이름은 타입 데이터(project_types.json)의 scaffold_files와 같게 둔다.
export interface ScaffoldFileSpec
{
    path: string;
    // 내용을 타입 데이터에 바로 적는다. 짧고 그 타입에만 있는 시작 파일에 쓴다.
    content?: string;
    // 내용이 들어 있는 파일의 경로 (엔진 폴더 기준). 길거나 여러 타입이 함께 쓰는 시작 파일에 쓴다. content 대신 적는다.
    content_file?: string;
}
