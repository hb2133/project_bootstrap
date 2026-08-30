# Task

## Context
- TODO 01에서 선택형 애드온의 최소 생성 기반을 만들었다.
- Node.js, WXT, Electron용 Supabase 프로필은 플랫폼별 기본 코드와 협업 매뉴얼을 제공한다.
- 다음 세션에서는 실제 사용자 관점 테스트와 장기 구조 결정을 이어간다.

## Current Snapshot
- GUI는 프로젝트 타입 미선택 상태로 시작한다.
- 프로젝트 타입을 고르면 호환 프로필이 있는 애드온만 체크박스로 표시한다.
- CLI는 반복 가능한 `--addon`을 받고 존재 여부와 프로젝트 타입 호환성을 검증한다.
- 선택한 Supabase 프로필은 `src/core/addons/supabase/`에 환경·Client·오류·Auth Gateway·DB 타입 자리를 생성한다.
- 플랫폼별 준비 매뉴얼은 `AgentWorks/docs/addons/supabase/`에 복사된다.
- 선택된 모든 애드온은 동적 `AgentWorks/docs/addons/ADDON_INDEX.md`에 등록된다.
- 생성 프로젝트의 docs index에는 add-on index 탐색 링크만 동적으로 추가된다.
- Node.js, WXT, Electron 자동 생성 테스트와 Windows GUI 내부 동작 검증은 통과했다.
- 실제 migration, 로그인 방식/UI와 도메인 Repository는 아직 만들지 않는다.
- Node.js는 Browser/Server Client와 `@supabase/ssr` cookie 기반을 제공한다.
- WXT는 `browser.storage.local` Auth storage와 URL 자동 감지를 끈 Extension Client를 제공한다.
- Electron은 공개 환경값 명시 주입과 교체 가능한 renderer Auth storage를 제공한다.
- 프레임워크 초기화 시 필요한 Supabase npm 패키지를 자동 설치한다.

## Structure To Confirm
- 생성 코드 경로는 `src/core/addons/`를 사용한다.
- 애드온별 `addon.json`을 파일로 둘지, 중앙 `bootstrap_config.json`만 사용할지 결정한다.
- 기존 프로젝트 루트에 적용할 때 파일 충돌을 거부·건너뛰기·덮어쓰기 중 어떤 정책으로 처리할지 결정한다.
- 생성 프로젝트에 설치된 애드온 목록을 별도 manifest로 기록할지 결정한다.
- 애드온 문서는 `docs/addons/<addon_id>/`에 격리하고 동적 `ADDON_INDEX.md`에서 색인한다.
- 향후 의존성, 충돌, 하위 기능(Database/Auth/Storage/Realtime)을 설정 계약에 언제 추가할지 결정한다.

## Manual Test Plan
1. Windows에서 `tkinter_launcher/bootstrap_launcher.py`를 실행한다.
2. 플랫폼 미선택 상태에서 애드온 안내 문구를 확인한다.
3. Node.js, WXT, Electron을 차례로 선택해 각 Supabase 표시 이름을 확인한다.
4. Flutter를 선택했을 때 Supabase 선택이 해제되고 목록에서 사라지는지 확인한다.
5. Supabase 선택 시 명령 미리보기에 `--addon supabase`가 한 번만 나타나는지 확인한다.
6. 프레임워크 초기화를 끄고 임시 프로젝트를 생성한다.
7. 생성된 폴더와 플랫폼별 매뉴얼을 직접 연다.
8. Supabase를 선택하지 않은 프로젝트에는 관련 산출물이 없는지 비교한다.

## Decision Notes
- 공통 provider 기반은 생성하지만 실제 Supabase migration/RLS, 인증 방식과 도메인 Repository는 생성 프로젝트의 별도 작업으로 구현한다.
- 세 플랫폼 템플릿은 서로 공유 import하지 않고 독립 원본을 유지한다.
- 자동 검증 통과만으로 GUI UX와 문서 가독성이 확정된 것으로 보지 않는다.
- 애드온은 기본 `project-rules/architecture/`와 `project-rules/platform/` 문서를 수정하지 않는다.
- 문서 탐색 순서는 `docs/INDEX.md -> addons/ADDON_INDEX.md -> addons/<addon_id>/<manual>`로 고정한다.
- 초기 코드 범위는 provider 기반까지만이며 실제 테이블 쿼리는 도메인 Repository adapter에서 구현한다.
- 인증 방식과 callback은 플랫폼·사용자 요구사항 합의 전에는 자동 생성하지 않는다.

## Resume Instruction
- 먼저 이 문서와 `Checklist.md`를 읽는다.
- GUI 실사용 결과를 `Observed Results` 섹션으로 추가한다.
- 구조 결정은 `AgentWorks/docs/architecture/ADDON_TEMPLATE_ARCHITECTURE_V1.md`에 고정 규칙으로 반영한다.

## Observed Results
- Node.js, WXT, Electron 자동 생성에서 `docs/INDEX.md -> addons/ADDON_INDEX.md -> addons/supabase/<manual>` 링크를 확인했다.
- 애드온 미선택 생성 결과에는 `docs/addons/`와 docs index의 애드온 항목이 모두 없음을 확인했다.
- 두 개의 시험 애드온을 입력해 하나의 동적 index에 모든 선택 항목과 개별 문서 링크가 생성됨을 확인했다.
- Windows에서 세 플랫폼을 실제 프레임워크 초기화하고 Supabase 패키지 자동 설치를 확인했다.
- Node.js production build, WXT compile, Electron TypeScript 검사를 통과했다.
- Windows GUI를 사람이 직접 조작하며 확인하는 실사용 테스트는 아직 남아 있다.
- 사용자 생성 결과에서 빈 `project-rules/platform/`이 애드온 경로로 오인되는 것을 확인했다.
- `platform/`은 실제 플랫폼 규칙이 있는 타입에서만 생성하고, 애드온은 계속 `docs/addons/`에 격리하도록 수정했다.
- 폴더 생성만 바뀌고 복사된 `docs/INDEX.md` 구조도에는 범용 `platform/` 안내가 남는 누락을 확인했다.
- docs index 구조도를 실제 애드온 색인과 플랫폼 규칙 문서 존재 여부에 맞춰 동적으로 렌더링하도록 수정했다.
- 생성 프로젝트에 별도 애드온 아키텍처 문서를 추가하지 않고, 동적 `ADDON_INDEX.md`에 공통 구현 경계를 짧게 안내하기로 했다.
- 외부 애드온은 단일 Panel 사용이어도 도메인 Manager 경계를 두고 실제 공급자 호출은 Repository adapter에 격리한다.
