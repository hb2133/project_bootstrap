import type { PostCreateNote } from '@/define/MessageTypes';
import type { ScaffoldFileSpec } from '@/managers/scaffold_manager/ScaffoldManagerTypes';

// 타입 데이터(project_types.json)에서 타입 하나의 값. 키 이름은 JSON 파일과 같게 둔다.
// 타입의 에이전트 문서는 이 데이터에 적지 않는다. templates/types/<타입 이름> 폴더를 통째로 복사한다.
// 그 타입이 실행하는 명령(프레임워크 초기화, 만든 뒤 검증)도 여기에 적지 않는다. 그 타입을 만드는 클래스(project_builder_manager/builders)에 있다.
// 화면과 명령에 보이는 글도 적지 않는다. 화면은 Strings.ts에, 명령은 BootstrapTaskStrings.ts에 있다.
export interface ProjectTypeConfig
{
    scaffold_dirs?: string[];
    scaffold_files?: ScaffoldFileSpec[];
    // 이 타입을 만들 때 설치되는 주요 패키지. 만들기 전에 이들이 요구하는 Node.js 버전을 npm에 물어서 점검한다.
    node_requirement_packages?: string[];
    // 만들어진 프로젝트에 설치되는 패키지 전체를 조사해 얻은 가장 낮은 Node.js 버전. npm에 묻지 못해도 이 값은 본다.
    // 주요 패키지가 적어 둔 요구보다, 그 패키지가 끌고 오는 다른 패키지의 요구가 더 높을 수 있어서 따로 둔다.
    node_minimum?: string;
    // 다 만든 뒤 결과 요약에 덧붙이는 안내. 만드는 데는 필요 없지만 그 타입을 쓰려면 알아야 하는 것이다.
    // 글이 아니라 안내의 이름(PostCreateNote)을 적는다. 글은 화면과 명령의 표에 있다.
    post_create_notes?: PostCreateNote[];
}
