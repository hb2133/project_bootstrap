# Project Bootstrap C4 Architecture

이 문서는 [C4 model 공식 가이드](https://c4model.com/)에 따라 Project Bootstrap을 두 단계로 설명합니다.

- Level 1: [System Context diagram](project-bootstrap-system-context.png)
- Level 2: [Container diagram](project-bootstrap-container.png)

Component와 Code 단계는 현재 문서화 범위에 포함하지 않습니다.

## Level 1 — System Context

![Project Bootstrap System Context diagram](project-bootstrap-system-context.png)

### 범위

중앙의 Project Bootstrap 소프트웨어 시스템 하나를 범위로 삼고, 직접 연결된 사용자와 외부 시스템을 표시합니다.

### 주요 관계

- 개발자는 프로젝트 유형·경로·옵션을 선택해 생성을 실행합니다.
- Project Bootstrap은 Next.js·WXT·Electron·Flutter 프레임워크 초기화 명령을 호출합니다.
- Project Bootstrap은 선택에 따라 로컬 Git 저장소와 첫 커밋을 만듭니다.
- 생성된 프로젝트에는 프레임워크 코드, 아키텍처 골격, AgentWorks와 선택형 애드온이 합성됩니다.
- 개발자와 AI 코딩 에이전트는 생성된 프로젝트의 동일한 규칙·WorkDocs를 기준으로 구현과 검증을 이어갑니다.

## Level 2 — Container

![Project Bootstrap Container diagram](project-bootstrap-container.png)

### 시스템 내부 컨테이너

| Container | Technology | Responsibility |
| --- | --- | --- |
| Tkinter Launcher | Python, Tkinter | 프로젝트 유형·경로·Git·애드온 옵션 입력, 명령 미리보기, 실행 로그 표시 |
| Bootstrap CLI | Python, argparse, subprocess | 입력 검증, 프레임워크 초기화, 플랫폼 후처리, 하네스·애드온 합성, Git 초기화 |
| Prerequisite Checker | Python, shutil, subprocess | 프로젝트 유형별 필수 명령 탐지와 선택적 Linux 패키지 설치 지원 |
| Template & Config Catalog | JSON, Markdown, TypeScript/Dart templates | 프로젝트 프로필, 스캐폴드, 아키텍처 규칙, WorkDocs와 애드온 보관 |

### 외부 의존성

- Framework Toolchains: npm/npx 기반 Next.js·WXT·Electron 도구와 Flutter CLI
- Local Git: 생성된 프로젝트의 저장소 초기화와 첫 커밋
- Generated Project: Project Bootstrap이 작성하는 대상 작업 공간

## 표기 원칙

- 각 그림은 다이어그램 종류와 범위를 제목에 명시합니다.
- 모든 요소에 타입, 이름, 한 줄 책임을 표시하고 Container에는 기술을 함께 적습니다.
- 화살표는 단방향이며 관계 의도와 통신 기술 또는 매체를 라벨로 표시합니다.
- 색상과 선의 의미는 각 그림 하단 범례에 설명합니다.

## Source

- [C4 model — System context diagram](https://c4model.com/diagrams/system-context)
- [C4 model — Container diagram](https://c4model.com/diagrams/container)
- [C4 model — Notation](https://c4model.com/diagrams/notation)
- [C4 model — Review checklist](https://c4model.com/diagrams/checklist)
