// TemplateManager가 내놓는 자료형.

// 복사할 문서 하나. 키 이름은 애드온 데이터(addons.json)의 docs_copy와 같게 둔다.
export interface DocumentCopySpec
{
    path: string;
    destination?: string;
    mode: string;
}
