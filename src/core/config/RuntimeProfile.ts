// main / preload / renderer가 함께 참조하는 런타임 정책 값.
// 환경 분기는 다른 파일에 흩뿌리지 않고 이 파일에서만 정의한다.

export const WindowProfile = {
    Title: 'Project Bootstrap',
    Width: 1180,
    Height: 800,
    MinWidth: 1180,
    MinHeight: 720,
};

// 생성에 쓰는 템플릿이 있는 폴더를 정하는 값. 타입과 애드온의 데이터는 코드와 함께 묶여 있다 (src/assets/text_data).
// 생성 로직 자체는 src/managers의 매니저들이 수행한다.
export const EngineProfile = {
    // 이 환경 변수에 폴더를 주면 그 폴더의 템플릿을 쓴다. 그 폴더에 데이터 파일도 있으면 묶인 데이터 대신 그것을 쓴다.
    EngineRootVariable: 'PROJECT_BOOTSTRAP_ENGINE_ROOT',
    // 바꾼 엔진 폴더에서 데이터 파일(<이름>.json)을 찾는 자리. 이 저장소에서 데이터가 있는 자리와 같다.
    DataPath: 'src/assets/text_data/json_data',
    // 새 프로젝트에 통째로 복사하는 문서 폴더. 타입별 폴더(<TypeTemplatesPath>/<타입 이름>)와 모든 타입 공용 폴더.
    TypeTemplatesPath: 'templates/types',
    CommonTemplatePath: 'templates/common',
    // 화면 없이 실행할 때의 명령(앱 실행 파일 이름). 화면의 "실행 명령"과 설치 안내에 그대로 보여준다.
    CliCommand: 'project-bootstrap',
};

// 필요한 도구(Node.js, Flutter, Git) 안내에 관한 값.
export const ToolProfile = {
    // 개발 실행에서만 읽는다. 도구가 없는 상태와 설치 과정을 실제 설치 없이 화면에서 확인할 때 쓴다.
    // 형식: "flutter,git" (설치 성공), "flutter,git:fail" (설치 실패), "flutter,git:manual" (자동 설치 불가)
    SimulationVariable: 'PROJECT_BOOTSTRAP_SIMULATE_MISSING_TOOLS',
};

// Git 사용자 정보(user.name, user.email)가 없는 PC에서 새 프로젝트의 첫 커밋에 쓰는 임시 작성자.
// 새 프로젝트의 저장소 설정에만 넣는다. 이 PC의 Git 설정은 건드리지 않는다.
export const GitFallbackIdentity = {
    Name: 'LocalBootStrapSystem',
    Email: 'local@bootstrap.invalid',
};

// 브라우저 확장의 화면을 고르지 않았을 때의 기본 화면. 화면 이름의 목록은 define/GenerationTypes.ts에 있다.
export const DefaultWxtUiEntry = 'popup';
