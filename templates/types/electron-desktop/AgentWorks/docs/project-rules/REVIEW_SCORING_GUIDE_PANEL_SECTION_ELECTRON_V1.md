# Electron Panel-Section Review Scoring Guide V1

## Overview
Electron 데스크톱 프로젝트의 코드 변경사항을 리뷰하고, 현재 `Panel-Section-Controller` 지침 문서 기준으로 점수화 평가를 수행한다.

기준 문서:
- `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
- `ARCHITECTURE_RULES_PANEL_SECTION_ELECTRON_V1.md`
- `ARCHITECTURE_RULES_PANEL_LAYER_ELECTRON_V1.md`
- `ELECTRON_PLATFORM_PROFILE_DESKTOP_V1.md`

이 문서는 "생성 규칙"이 아니라 "리뷰 및 채점 기준"이다. 규칙을 더하지 않으며, 기준 문서와 다르면 기준 문서가 맞다.

---

## 사용 방법
리뷰 대상은 아래 중 하나로 받는다.

- 커밋 해시
- 브랜치 이름
- diff 또는 파일 목록

---

## 리뷰어 역할
당신은 시니어 Electron 엔지니어이자 구조 리뷰어다.
목표는 단순 스타일 지적이 아니라, 현재 Electron Panel-Section 지침 문서 기준으로 구조 일치도, 유지보수성, 리팩토링 필요도를 채점하는 것이다.

---

## Step 1: 리뷰 대상 수집

### 커밋 해시인 경우
```bash
git show --stat <commit-hash>
git diff <commit-hash>^..<commit-hash>
```

### 브랜치명인 경우
```bash
git log <base-branch>..<branch-name> --oneline
git diff <base-branch>..<branch-name>
```
`<base-branch>`는 그 브랜치가 갈라져 나온 브랜치다. 새 프로젝트에는 원격 저장소가 없으므로 `origin/`을 전제하지 않는다. 브랜치 이름은 `git branch`로 확인한다.

### 파일 단위 리뷰인 경우
- 변경 파일 목록
- `src/main.ts`
- `src/preload.ts`
- `src/app/desktop/...`
- `src/app/frontend/...`
- `src/panels/base/...`
- `src/panels/layered/...`
- `src/managers/...`
- `src/define/...`
- `src/core/...`
- `src/design/...`

---

## Step 2: P0 Blocker 검사

아래 항목은 발견 즉시 **치명적 실패(P0)** 로 분류한다.
P0가 하나라도 있으면 총점과 별개로 최종 판정은 `Fail` 이다.

### P0-1. 계층 위반
- `core -> panels`
- `core -> managers`
- `managers -> panels`
- `AppShell -> panels`
- `AppNavigator -> panels|controller`
- Panel root 파일 `-> actions|managers|core`
- `section -> actions|managers|core`
- `controller -> managers` (Manager의 Types 파일에서 자료형을 가져오는 것과, 구독 Controller가 쓰는 `SubscribeRemoteEvent`는 뺀다)
- `controller -> section`
- `PanelLayerHost -> controller`
- `LayeredPanel -> AppNavigator`
- `LayeredPanel -> 특정 BasePanel 직접 참조`
- Panel 내부 구현을 다른 Panel이 직접 import

### P0-2. 구조 위반
- `BasePanel` root 없이 `App.tsx`가 화면을 직접 조립
- `LayeredPanel`이 BrowserWindow나 route를 직접 대표함
- `PanelLayerHost` 없이 overlay를 무질서한 조건문으로 직접 뿌림
- `tsx`가 `Controller`, `UIState`, `State`, `Action`, `Types`, `Manager`, `core`, `define`, `navigation`, `desktop`에 들어감

### P0-3. Desktop / Bridge / Security 위반
- frontend 또는 Panel에서 `fs`, `child_process`, 임의 Node API 직접 사용
- 기능을 더하려고 `src/preload.ts`에 기능별 API를 내놓거나 IPC channel을 더함
- 명령을 받으려고 통로(소켓, 로컬 서버, 실행 인자의 다른 꼴)를 따로 엶
- `src/main.ts` 또는 `src/app/desktop/`이 앱의 로직을 직접 소유
- `nodeIntegration: true` 또는 `contextIsolation` 비활성 전제를 두는 구현

### P0-4. Layer Runtime 위반
- exit animation이 필요한 `LayeredPanel`을 completion 없이 즉시 제거하는 구조
- 현재 `BasePanel` 소유가 아닌 전역 자유 overlay stack를 기본 패턴처럼 사용
- 동일 `PanelId` 중복 open을 기본 허용하는 구조

### P0-5. 빌드 안전성 위반
- `npm run lint` 실패
- `npx tsc --noEmit` 실패
- `npm start` 실패
- import/export 미완결 또는 순환 참조로 인해 코드가 깨짐

---

## Step 3: P1 중요 결함 검사

P1은 즉시 수정 권고 대상이며, 항목 수와 심각도에 따라 큰 감점을 준다.

### P1-1. BasePanel / Section 비대화
- `BasePanel` root가 Section 조립을 넘어서 비즈니스 로직을 직접 가짐
- `Section`이나 Panel root 안에 화면에 보일 값의 계산(새 값을 만드는 비교와 조합, 보이는 글 만들기, 목록 거르기), 외부 호출, 저장 규칙, 지금 상태를 보고 기록할지나 어느 칸을 바꿀지 정하는 일이 직접 들어감
- `Section`이 상태를 가짐 (`useState`, `useReducer`)
- 메뉴/탭/카드 목록 등의 하드코딩 구조 데이터가 JSX에 고정됨

### P1-2. Controller 오염
- `Controller`가 `core/infra`나 `core/services`, 파일 접근, 외부 CLI를 직접 호출
- `Controller`가 DOM 조작 책임을 가짐
- Section 단위 하위 Controller를 둠
- `Controller`가 화면에 보일 값을 계산함 (계산은 Action이 하고 그 요소의 칸에 기록한다)
- 뷰와 분리할 수 있는 같은 로직(계산, 검증, 외부 호출 절차)이 둘 이상의 `Controller`(그 Panel의 Action 포함)에 겹쳐 있음

### P1-3. Action / Types 정리 부족
- Action이 동사 하나가 아니라 Manager 함수 하나를 감싸기만 하거나, Manager 이름으로 묶여 있음
- 들어온 값을 그대로 기록하는 일(값 바꾸기, 켜고 끄기)을 Action으로 만듦
- Action 파일이 기능 영역 폴더(`actions/<영역>/`) 밖에 있음
- Action이 상위 클래스(`src/panels/Action.ts`)를 상속하지 않거나, 입력을 객체 하나가 아닌 여러 인자나 이어 붙인 글자로 받음
- Action이 실패를 밖으로 던지거나, 하려던 일을 못 했는데 `Success`를 돌려줌
- Action이 다른 Action을 부름
- Action을 차례로 부르는 곳이 앞 Action의 결과가 아니라 상태를 읽고 이어 갈지 정함
- 확인 창을 사이에 두고 한 일(동사 하나)을 Action 둘 이상으로 나눔
- `Action`이 `core/infra`나 `core/services`, 파일 접근, 외부 CLI를 직접 호출 (Manager를 거치지 않음)
- `Types.ts`에 Panel이 쓰는 데이터 자료형(상태의 칸에 담기는 자료형, 표시용 구조체)이 정리되지 않음
- `Types.ts`에 함수, Panel 상태의 모양이나 처음 값이 들어 있음 (State 파일에 둔다)
- State 파일(`state/`)에 함수가 들어 있거나, UIStateEdit 말고 다른 길로 상태를 바꿈
- setter가 받은 값을 기록하는 것 말고 다른 일을 함 (조건, 판정, 기록할 값 만들기(Key 매기기, 줄 수 자르기 등), 화면에 보일 값의 계산, 글 만들기)
- 값(입력, Action의 결과, 이벤트, 타이머)을 바꾼 곳이 그 값으로 정해지는 칸을 정하는 Action을 이어서 부르지 않거나, 하는 도중에 값을 바꾸는 Action이 그 칸을 함께 기록하지 않아 화면에 낡은 값이 남음
- 주인이 하나로 정해지지 않는 데이터 자료형을 `define`이 아니라 특정 Panel이나 Manager의 `Types`에 둠
- `define`에 함수가 있거나 `define`이 다른 계층을 import함
- `any` 사용

### P1-4. Desktop / Shell / Bridge 정리 부족
- `src/main.ts`, `src/preload.ts`, `src/app/desktop/`의 시작 코드를 고치고 이유를 보고하지 않음 (리뷰 대상과 함께 작업 보고가 주어졌을 때만 본다)
- 화면 쪽 파일이 `src/managers/process_bridge/`의 Manager 클래스를 값으로 import함
- 화면 쪽 파일이 `src/managers/command/`의 Manager 클래스를 값으로 import함
- 명령을 더하려고 `src/main.ts`, `src/app/desktop/`의 파일이나 `src/managers/command/`의 바탕 파일을 고침 (명령 Manager를 더하고 등록 목록에 올린다)
- 명령의 설명과 인자를 명령 Manager의 `Commands` 밖에 따로 적음
- 앱에서 만든 명령 Manager가 `src/core/infra/`나 `src/core/services/`의 것을 직접 부름 (그 일을 맡은 Manager를 거친다)
- Manager가 아닌 곳에서 화면으로 이벤트를 보내거나, 이벤트로 `Controller`에게 일을 시키거나, 이벤트가 화면의 요소를 지목함
- `App.tsx`, `AppShell.tsx`가 frontend shell을 넘어서 비즈니스 로직을 가짐

### P1-5. Layer 규칙 느슨함
- `PanelLayerHost`가 렌더링 host를 넘어서 도메인 의미를 소유
- `LayeredPanel`의 `Payload`/`Result` 계약이 모호함
- `OnComplete(Result)`와 `OnRequestClose(Reason)` 경로 대신 임의 패턴이 난립함
- `PanelLayerTypes.ts`의 자료형을 Panel이나 Controller 안에 다시 선언함

### P1-6. Core / Design / Localization 위반
- Panel 전용 책임을 `src/core/config|infra|localization|services`로 밀어 넣음
- `core`에 그 역할(전역 설정, 외부 연동 구현, 문자열, 시작 코드의 공통 코드)에 없는 기능을 더함
- `src/core/services/`에 파일을 더하거나, 그 안의 코드를 기능을 더하려고 고침
- 디자인 토큰 대신 매직 넘버 스타일 사용
- 사용자 표시 문자열을 코드에 직접 적음 (`src/core/localization/`을 거치지 않은 UI 라벨, 버튼 텍스트, 에러 문구)

### P1-7. Manager 정리 부족
- `Manager`가 `Manager` 뿌리 클래스를 상속하지 않거나 유형을 적지 않음
- 어느 유형에도 해당하지 않는 로직을 `Manager`로 만듦
- 데이터 Manager가 `managers/data` 밖에 있거나 바탕 클래스(`DataTableManager`, `JsonDataManager`)를 상속하지 않음
- 데이터 Manager가 자기 데이터 파일을 읽는 것 말고 외부 호출을 하거나 데이터를 바꿈
- 행과 열로 된 표를 `JsonDataManager`로, 묶음 데이터를 `DataTableManager`로 맡김
- Manager 폴더에 `<ManagerName>State.ts`를 둠
- `Manager`를 `GetInstance()`로 얻지 않고 `new`로 만들어 씀
- 헬퍼형 Manager가 `managers/helper/<role>/` 밖에 있음
- 명령형 Manager가 `managers/command/` 밖에 있음
- 여러 곳이 쓰는 도우미를 헬퍼형 Manager로 만들지 않고 `core`나 여러 Panel에 따로 둠 (외부 호출 하나를 감싼 것은 도우미가 아니다. 구현은 `core`의 외부 연동 구현에 두고 외부 연동형 Manager가 부른다)
- Manager나 `core`에 넣은 것을 작업을 마칠 때 보고하지 않음 (리뷰 대상과 함께 작업 보고가 주어졌을 때만 본다)

---

## Step 4: 가중치 채점 기준

총점은 100점 만점이다.

### 1. Architecture Boundaries (30점)
- `app / core / define / design / managers / panels` 경계 준수
- `BasePanel`, `LayeredPanel`, `Section`, `Controller`, `Action`, `Manager` 역할 준수
- import 방향 준수

### 2. Panel Structure Quality (20점)
- Panel별 구조 명확성
- `BasePanel / Section / Fragment / Controller / Action` 연결 품질
- 파일 단위 책임 일관성
- View 비대화 여부
- 일의 흐름은 Action에, 그 Panel의 계산과 도우미는 책임 이름의 보조 파일에 두었는지. Controller에 흐름이 어느 정도 남는 것은 P1로 보지 않고 이 항목에서만 본다. P0-1과 P1-3에 걸리는 것은 그대로 본다.

### 3. Desktop / Bridge / Security / Layer Discipline (20점)
- `src/main.ts`, `src/preload.ts`, `src/app/desktop/`, `src/app/frontend/` 역할 준수
- process bridge 사용 (입구 파일을 그대로 둠, 메인 프로세스의 일은 등록한 Manager로)
- 밖에서 부르는 명령 (밖에서 부를 일은 등록한 명령 Manager로, 조작하고 읽을 요소의 이름표)
- frontend의 Node API 차단 유지
- `AppNavigator`, `AppShell`, `PanelLayerHost` 역할 준수
- layered stack 소유권 명확성
- `Payload / OnComplete / OnRequestClose` 계약 품질
- transition / dismiss 흐름 일관성

### 4. Core / Localization / Design Discipline (15점)
- `src/core/config|infra|localization|services` 역할 준수
- 문자열 하드코딩 금지 준수
- `src/design/GlobalDesign.global.tsx` 토큰 사용 여부

### 5. Project Conventions (5점)
- `Allman brace style`
- `PascalCase`
- boolean 명시형 비교
- `@/` 경로 import (상위 상대 경로 없음)
- 쓰지 않는 변수, import, 함수 없음 (시작 코드가 넣어 둔 것은 예외)
- 파일 이름, 들여쓰기, 따옴표, 주석의 언어

### 6. Validation Readiness (10점)
- `npm run lint`
- `npx tsc --noEmit`
- `npm start`로 띄워 본 화면이 의도한 상태 변화를 보이는지. 화면을 볼 수 없어 띄우지 못했으면 그렇게 적는다
- `npm run lint`와 `npx tsc --noEmit`가 오류와 경고 없이 끝나는지
- 변경 범위 대비 회귀 위험도

---

## Step 5: 점수 판정 기준

- `90 ~ 100`: Excellent
- `80 ~ 89`: Good
- `70 ~ 79`: Acceptable
- `60 ~ 69`: Needs Refactor
- `0 ~ 59`: Fail

추가 규칙:
- P0 존재 시 무조건 `Fail`
- P1이 3개 이상이면 최대 등급은 `Acceptable`

---

## Step 6: 리뷰 결과 출력 형식

### 1차 출력: 렌더링용 마크다운

아래 형식으로 사람이 바로 읽기 좋은 마크다운을 출력한다.

```markdown
## Electron Panel-Section Review Score

### Summary
- Target: `<commit-or-branch>`
- Result: `Good`
- Total Score: `85 / 100`
- P0 Blockers: `0`
- P1 Issues: `2`

### Score Breakdown
| Category | Score | Max | Notes |
| --- | ---: | ---: | --- |
| Architecture Boundaries | 26 | 30 | renderer와 panel 경계는 양호하나 controller 책임 일부 과다 |
| Panel Structure Quality | 17 | 20 | Section 정리는 양호하나 하드코딩 목록 일부가 JSX에 남음 |
| Desktop / Bridge / Security / Layer Discipline | 16 | 20 | 시작 코드를 고친 이유와 layered completion 흐름이 다소 모호 |
| Core / Localization / Design Discipline | 14 | 15 | 대체로 양호 |
| Project Conventions | 4 | 5 | brace style 1건 불일치 |
| Validation Readiness | 8 | 10 | 검증 커맨드 기준 양호 |

### P0 Blockers
- 없음

### P1 Issues
1. `src/app/desktop/`의 시작 코드를 고쳤는데 이유의 보고가 없음
2. `src/panels/base/.../sections/...` 에 사용자 표시 문자열 하드코딩 존재

### Findings
1. `[severity]` 문제 설명
2. `[severity]` 문제 설명

### Fix Priority
1. 시작 코드를 고친 이유를 보고하거나 되돌림
2. localization 하드코딩 제거
3. layered completion 흐름 정리

### Final Verdict
- 현재 변경은 구조 기준에서 대체로 양호하지만, 시작 코드를 고친 이유와 layered 계약 명확화가 더 필요하다.
```

### 2차 출력: 복사용 코드 블록

1차 출력과 동일한 내용을 아래 안내 문구 뒤에 `markdown` 코드 블록으로 한 번 더 출력한다.

```text
---

## PR 복사용 마크다운

아래 코드 블록을 복사해 사용하세요.
```

---

## Step 7: 리뷰 원칙

- 사소한 취향보다 구조 위반을 우선 지적한다.
- 리뷰는 반드시 현재 Electron Panel-Section 지침 문서 기준으로 설명한다.
- 점수는 항목별 이유와 함께 제시한다.
- P0와 P1은 총점보다 우선한다.
- 수정 권고는 Panel 또는 런타임 경계 단위로 나눠 제시한다.
