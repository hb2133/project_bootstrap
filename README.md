# Project Bootstrap

게임 엔진 런처에서 프로젝트 유형을 고르듯, 앱 기술 스택을 선택하면 프레임워크 초기화부터 아키텍처 골격과 AI 협업 문서까지 한 번에 준비하는 Python 기반 프로젝트 생성 도구입니다.

단발성 이벤트·프로모션 프로젝트처럼 준비 시간이 짧은 작업에서도 반복적인 환경 구성과 인수인계를 표준화하고, 개발자와 AI 에이전트가 같은 규칙을 읽은 상태에서 바로 구현과 검증을 시작하도록 만드는 것이 목표입니다.

![Project Bootstrap의 Next.js 프로젝트 생성 화면](docs/images/project-bootstrap-launcher.png)

## C4 아키텍처 다이어그램

Project Bootstrap의 책임과 외부 연동을 C4 모델의 System Context와 Container 단계로 문서화했습니다.

### 1. System Context

![Project Bootstrap System Context diagram](docs/architecture/project-bootstrap-system-context.png)

개발자와 AI 코딩 에이전트가 Project Bootstrap 및 생성된 프로젝트와 어떻게 관계를 맺는지, 프레임워크 도구·Git이 어떤 외부 의존성인지 보여줍니다.

### 2. Container

![Project Bootstrap Container diagram](docs/architecture/project-bootstrap-container.png)

Project Bootstrap 경계 안의 Tkinter 실행기, Bootstrap CLI, 필수 도구 점검기, 템플릿·설정 카탈로그가 어떤 책임을 나눠 갖고 통신하는지 보여줍니다.

- [다이어그램 해설과 모델링 근거](docs/architecture/README.md)
- [System Context SVG 원본](docs/architecture/project-bootstrap-system-context.svg)
- [Container SVG 원본](docs/architecture/project-bootstrap-container.svg)

## 주요 기능

- Next.js, WXT, Electron, Flutter 데스크톱·모바일 프로젝트 초기화
- 플랫폼별 AppShell, navigation, panel layer, Panel·Section·Controller·Manager 골격 생성
- `AgentWorks/` 운영 문서, WorkDoc, 기획·리뷰 절차를 프로젝트에 함께 구성
- CLI와 Tkinter GUI에서 프로젝트 유형, 경로, Git, 애드온 선택
- 실행 전 사전 명령 점검, 드라이런, 실행 명령 미리보기와 로그 제공
- 로컬 Git 저장소 초기화와 첫 커밋 자동화
- Node.js, WXT, Electron용 선택형 Supabase 기반 골격과 연동 매뉴얼 제공

## 지원 프로젝트 유형

| 프로젝트 유형 | 프레임워크 초기화 | 생성 대상 |
| --- | --- | --- |
| `nodejs-front` | `create-next-app` | Next.js App Router + TypeScript |
| `wxt-browser-extension` | `wxt init` | React 기반 WXT 브라우저 확장 |
| `electron-desktop` | `create-electron-app` | Electron Forge + React + TypeScript |
| `flutter-desktop` | `flutter create` | Windows·Linux 데스크톱 앱 |
| `flutter-mobile` | `flutter create` | Android·iOS 모바일 앱 |

현재 UE·Unity 프로젝트를 직접 생성하지는 않습니다. 게임 엔진 런처의 일관된 시작 경험을 앱 개발 환경과 AI 협업 프로세스에 적용한 도구입니다.

## 빠른 시작

Python 3.10 이상을 권장합니다. 선택한 프로젝트 유형에 따라 Node.js/npm, Flutter 또는 Git이 추가로 필요합니다.

먼저 필수 명령을 확인합니다.

```bash
python scripts/install_prerequisites.py nodejs-front
```

생성될 작업을 파일 변경 없이 확인합니다.

```bash
python scripts/bootstrap.py nodejs-front sample-app D:\projects --init-framework --git --dry-run
```

실제 프로젝트를 생성합니다.

```bash
python scripts/bootstrap.py nodejs-front sample-app D:\projects --init-framework --git
```

Supabase 기반 골격을 함께 구성하려면 호환 프로젝트 유형에서 애드온을 선택합니다.

```bash
python scripts/bootstrap.py nodejs-front sample-app D:\projects --init-framework --git --addon supabase
```

기존 프로젝트 루트에 운영 문서와 골격을 합성할 때는 `--use-existing-root`를 사용합니다. 기존 파일은 자동으로 덮어쓰기 전에 현재 충돌 정책을 반드시 확인하세요.

## GUI 실행기

CLI 인자를 직접 작성하지 않고 프로젝트 유형과 옵션을 선택할 수 있습니다.

```bash
python tkinter_launcher/bootstrap_launcher.py
```

GUI는 다음 정보를 한 화면에서 제공합니다.

- 프로젝트 유형과 이름, 대상 경로
- WXT UI 엔트리포인트
- 호환 가능한 선택형 애드온
- 프레임워크 초기화와 Git 옵션
- 최종 실행 명령 미리보기
- 부트스트랩 실행 로그

## AI 협업 하네스

생성된 프로젝트에는 코드 골격만이 아니라 AI와 사람이 같은 기준으로 작업하기 위한 `AgentWorks/`가 포함됩니다.

```text
AgentWorks/
├─ INDEX.md
├─ docs/
│  ├─ project-rules/architecture/
│  ├─ project-rules/review/
│  └─ project-rules/platform/
├─ WorkDocs/
│  ├─ cooperation/
│  ├─ bugfix/
│  ├─ templates/
│  └─ create_workdoc.py
└─ planning/
```

- `docs/`: 플랫폼별 Panel·Section·Controller·Manager 경계와 리뷰 기준
- `WorkDocs/`: 실제 작업 단위, 체크리스트, 리뷰와 커밋 가능 상태
- `planning/`: 구현 전 Panel 구성과 작업 단계 설계

이 구조를 통해 Codex·Claude 같은 AI 에이전트가 프로젝트 규칙, 현재 작업 상태와 검증 기준을 먼저 읽고 구현하도록 유도합니다.

## 생성 흐름

```text
프로젝트 유형·옵션 선택
→ 필수 도구와 입력값 검증
→ 프레임워크 초기화
→ 플랫폼별 후처리와 실행 골격 생성
→ AgentWorks 하네스 복사
→ 선택형 애드온과 연동 문서 합성
→ .gitignore 및 로컬 Git 초기화
→ 실행 로그와 생성 결과 출력
```

## 저장소 구조

```text
project_bootstrap/
├─ scripts/
│  ├─ bootstrap.py
│  └─ install_prerequisites.py
├─ tkinter_launcher/
│  └─ bootstrap_launcher.py
├─ config/
│  └─ bootstrap_config.json
├─ addons/
│  └─ supabase/
├─ AgentWorks/
├─ docs/
│  ├─ BOOTSTRAP_USAGE_V1.md
│  └─ PREREQUISITES_USAGE_V1.md
└─ AGENTS.md
```

## 상세 문서

- [부트스트랩 사용법](docs/BOOTSTRAP_USAGE_V1.md)
- [필수 도구 점검](docs/PREREQUISITES_USAGE_V1.md)
- [GUI 실행기](tkinter_launcher/README.md)
- [애드온 템플릿](addons/README.md)
- [Supabase 애드온](addons/supabase/README.md)

## 현재 범위

- 프레임워크와 아키텍처의 시작 골격을 생성하며, 개별 제품의 도메인 기능을 대신 구현하지 않습니다.
- Supabase 애드온은 환경·클라이언트·오류·최소 Auth Gateway와 DB 타입 자리를 제공합니다. 실제 migration, RLS, 로그인 UI와 도메인 Repository는 생성된 프로젝트에서 별도로 설계합니다.
- Windows GUI의 최종 실사용 점검과 기존 프로젝트 파일 충돌 정책의 장기 규칙은 계속 보완 중입니다.
