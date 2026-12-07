// 생성 쪽의 여러 Manager가 함께 쓰는 고정된 이름. 어느 하나가 내놓는 것이 아니다.

export const WxtProjectType = 'wxt-browser-extension';
export const FlutterProjectTypes = ['flutter-desktop', 'flutter-mobile'];
// WXT가 만든 설정 파일(wxt.config.ts)에서 줄을 끼워 넣는 자리. 프레임워크 정리와 추가 기능이 함께 쓴다.
export const WxtConfigAnchor = 'export default defineConfig({';
// 생성기가 끝내지 못한 일을 적는 경고 문서. 만든 프로젝트 안의 경로다. 프로젝트의 AGENTS.md가 이 파일이 있으면 먼저 읽게 한다.
export const WarningsFilePath = 'AgentWorks/GENERATION_WARNINGS.md';
