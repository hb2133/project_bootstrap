# Project Request Brief — Project Bootstrap

## 1) 기본 정보
- Project Name: Project Bootstrap (폴더와 패키지 이름 `project-bootstrap`)
- 한 줄 설명: 새 프로젝트를 고르고, 이름을 정하고, 만드는 로컬 데스크톱 도구
- 핵심 목적: 템플릿 저장소의 Tkinter 런처를 대체한다. 기존 기능은 모두 유지하고 화면은 단순하게 한다.
- 생성 로직: `src/managers/`의 기능별 매니저(TypeScript), 타입과 애드온의 데이터(`src/assets/text_data/json_data/`), 템플릿(`templates/`).
  앱 실행 파일에 명령을 붙이면(`project-bootstrap call Project.Create ...`) 창 없이 같은 로직을 실행한다.
- 이 프로젝트 하나만으로 동작한다. 예전 저장소 `../project_bootstrap/`(밑줄)은 엔진을 옮겨 온 출처일 뿐이며 필요하지 않다.

## 2) 화면 원칙
- 화면은 하나이고, 위에서 아래로 한 번 읽으면 끝난다.
- 설명 문구를 두지 않는다. 글은 문제가 있을 때만 나온다 (이름 규칙 오류, 같은 이름의 폴더, 엔진을 찾지 못함).
- 같은 정보를 두 곳에 보여주지 않는다.
- 실행 로그는 생성 엔진의 출력을 빠짐없이 그대로 보여준다.
- 확인 창은 기존 폴더에 추가할 때처럼 위험할 때만 연다.

## 3) 화면 구성
- BasePanel 1개: `BootstrapBasePanel`
  - 설정 화면: 타입 선택 → 이름 · 위치 → 설정 → 추가 기능 → (필요한 도구가 없을 때만) 설치 안내 → 하단 버튼
  - 실행 화면: 왼쪽 진행 단계, 오른쪽 실행 로그
- LayeredPanel 1개: `ConfirmLayeredPanel` (공용 확인 창)
- 상세는 `PANELS/BootstrapBasePanel/panel_definition.md`를 본다.

## 4) 플랫폼
- Electron Desktop, Windows 우선. 최소 창 크기 1180x720.
- 테마는 라이트 하나만 둔다. OS가 다크 모드여도 앱은 밝게 유지한다. 실행 로그만 어두운 배경을 쓴다.
- renderer는 Node API를 쓰지 않는다. 엔진 실행, 폴더 선택, 클립보드는 preload bridge 뒤에 둔다.

## 5) 아직 하지 않은 것
- 도구가 정말 없는 PC에서 Node.js와 Git을 사용자 PATH 등록까지 설치해 보는 확인. 안내와 설치 기능은 들어갔고(화면 아래 `ToolNoticeSection`),
  세 도구 모두 실제 배포처에서 받아 푸는 것까지는 확인했다. Flutter는 실제 설치까지 확인했다. Linux에서는 자동 설치 없이 안내만 한다.

## 6) 폐기한 기획
- 예전 저장소에 남아 있는 `Bootstrap Electron Workbench` 기획(3단 배치, 섹션 6개, 창 2개)은 따르지 않는다.
  화면이 도구의 실제 일에 비해 과하다는 판단으로 2026-10-03에 폐기했다.
