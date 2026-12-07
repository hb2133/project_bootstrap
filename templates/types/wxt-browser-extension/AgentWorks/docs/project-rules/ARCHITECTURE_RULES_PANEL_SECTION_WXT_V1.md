# ARCHITECTURE RULES (Panel-Section, WXT Browser Extension Profile) V1

## 1) 문서 역할
- 이 문서는 WXT + TypeScript 브라우저 확장 프로젝트에서 `Panel-Section-Controller` 공용 규칙을 실제 경로와 파일 책임으로 매핑하는 플랫폼 전용 아키텍처 문서다.
- 공통 개념과 책임 정의는 반드시 `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`를 따른다.
- 이 문서는 공용 `Panel` 개념을 WXT 기준의 `BasePanel`, `LayeredPanel`, `Section`, `Fragment`, `Controller`, `Action`, `Manager`로 매핑한다.
- 이 문서는 구조, 경로, WXT entrypoint, UI surface bootstrap, BasePanel 전환, LayeredPanel 배치를 WXT 기준으로 고정한다.

## 2) 적용 범위
- 전제 프로젝트는 WXT + TypeScript 기반 브라우저 확장이다.
- WXT 기본 진입점은 `src/entrypoints/`다.
- `popup`, `options`, `sidepanel`, `background`, `content`를 전부 기본 세트처럼 생성하지 않으며, 프로젝트가 실제로 사용하는 entrypoint만 만든다.
- 전역 디자인 SSOT는 `src/design/GlobalDesign.global.tsx`다.
- UI layer는 React를 쓴다.
- 이 문서는 Next.js 웹앱, Electron 앱, 일반 Node 서버 앱용 범용 문서가 아니다.

## 3) 우선순위
- 1순위: `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
- 2순위: 본 문서와 `ARCHITECTURE_RULES_PANEL_LAYER_WXT_V1.md`. 둘이 다르면 본 문서가 맞다.
- 3순위: 그 밖의 프로젝트 문서
- 4순위: 개별 작업 요구사항
- 본 문서는 공용 문서의 개념을 실제 경로로 매핑하는 문서이며, 공용 문서의 개념을 변경할 수 없다.
- 공용 코어 문서가 플랫폼 문서라고 부르는 것이 본 문서다.
- `REVIEW_SCORING_GUIDE_PANEL_SECTION_WXT_V1.md`는 리뷰할 때 쓰는 채점 기준이다. 규칙을 더하지 않으며, 위의 1 ~ 3순위 문서와 다르면 그 문서가 맞다.

## 4) 공통 코딩 컨벤션
- 중괄호는 `Allman brace style`을 사용한다.
- 식별자 이름은 기본적으로 `PascalCase`를 사용한다.
- 언어, React, WXT가 이름을 정해 둔 것은 그 이름을 그대로 쓴다. props의 `children`, React와 WXT가 정한 속성과 설정 객체의 키(`className`, `onClick`, `matches`)가 그렇다. 직접 짓는 이름은 콜백의 인자와 직접 만든 훅 함수까지 `PascalCase`다. 직접 만든 훅 함수는 `Use`로 시작한다.
- `ts`와 `tsx` 파일의 이름은 `PascalCase`로 짓는다. 6절 구조도에 이름이나 이름 꼴(`<…>Controller.ts`, `<…>Types.ts`, `<…>Interface.ts`)이 정해진 파일은 그것을 따르고, 그 밖의 파일은 그 파일이 내놓는 대표 이름과 같게 짓는다. 폴더 이름은 소문자와 밑줄로 짓고, Panel, Section, 탭 묶음의 폴더는 그 이름을 그대로 쓴다. 프레임워크와 시작 코드가 정해 둔 파일 이름(`background.ts`, `content.ts`, `main.tsx`, `index.html`, `style.css`, `app.config.ts`, `GlobalDesign.global.tsx` 등)은 그대로 둔다. `src/assets/` 아래의 데이터 파일은 이 규칙의 대상이 아니다.
- `ts`와 `tsx` 코드의 들여쓰기는 공백 4칸, 문자열은 작은따옴표를 쓴다. JSON, HTML, CSS와 프레임워크가 만든 파일은 그 파일의 모양을 그대로 따른다.
- boolean 조건은 축약형 부정보다 명시형 비교를 우선한다.
- 예: `if(IsReady == false)`
- `src/` 하위 import는 `@/` 별칭 절대 경로를 기본으로 사용한다.
- 상위 상대 경로 import(`../`, `../../`)는 금지한다.
- 동일 폴더 로컬 파일만 상대 경로를 허용한다.
- `background.ts`, `content.ts`는 WXT build 중 Node 환경에서 import될 수 있으므로 실행 코드는 `main` 내부에 둔다.

## 5) 핵심 원칙
- 사용자와 직접 만나는 화면 구조는 `src/panels/` 아래에 둔다.
- `BasePanel`과 `LayeredPanel`은 공용 `Panel` 개념을 WXT에서 역할별로 나눈 플랫폼 프로파일 용어다.
- `src/entrypoints/`는 app route 트리가 아니라 WXT bundle input이자 surface bootstrap 경계다.
- `popup`, `options`, `sidepanel` 같은 UI surface는 각자 현재 surface의 `BasePanel`을 시작한다.
- `background`는 extension runtime entrypoint이며 `Panel`이 아니다.
- `content`는 기본적으로 content script entrypoint이며, 화면을 실제로 렌더링할 때만 내부 mount root 위에서 `BasePanel`을 시작할 수 있다.
- 현재 surface 안에서의 화면 교체는 `BasePanel` 전환으로 처리한다.
- `LayeredPanel`은 route 대상이 아니다.
- 현재 화면에서 어떤 `LayeredPanel`을 띄우고 닫을지는 현재 활성 `BasePanel`이 자기 로컬 layered stack으로 직접 관리한다.
- `LayeredPanel`은 여러 `BasePanel`에서 재사용할 수 있다.
- `Section`, `Tab`, Panel 내부 표시 상태 전환은 기본적으로 route가 아니라 현재 `BasePanel Controller` 상태로 처리한다.
- Panel 내부 시각 분해 단위는 `Section`이며, `tsx`는 시각 조립 파일에만 둔다.
- `Controller`, `UIState`, `State`, `Action`, `Types`는 `ts` 파일로 분리한다.
- Controller는 Manager를 부르지 않는다. Action은 외부 API, browser/chrome API, storage, 네트워크를 직접 호출하지 않고 `Manager`를 거친다. 어떤 Manager를 어떤 순서로 부를지는 Action이 정한다. 호출의 구현은 `src/core/infra/`에 둔다. `background.ts`와 `content.ts`는 받은 일을 `Manager`나 `core`에 넘기기만 한다.
- 화면이 시키는 일 가운데 background에서 해야 하는 것은 `src/managers/process_bridge/`의 Manager가 맡고, 화면 쪽에서는 Action과 화면 쪽의 다른 Manager가 그 Manager를 부른다 (8-8).
- 비시각 책임은 공용 코어 문서의 Manager 규칙에 해당할 때만 `src/managers/`에 둔다.
- `LayeredPanel`의 open/close lifecycle, focus/dismiss 정책 상세는 `ARCHITECTURE_RULES_PANEL_LAYER_WXT_V1.md`를 따른다.

## 6) 표준 디렉터리 구조
```text
.env
.env.publish
public/
wxt.config.ts
web-ext.config.ts

src/
├─ app.config.ts
├─ app/
│  ├─ navigation/
│  │  └─ AppNavigator.ts
│  ├─ panel_layer/
│  │  ├─ PanelLayerHost.tsx
│  │  └─ PanelLayerTypes.ts        # layered stack의 자료형
│  └─ shell/
│     └─ AppShell.tsx
├─ assets/
│  └─ text_data/
│     ├─ table/                    # 표 데이터 (CSV)
│     └─ json_data/                # 키 하나에 값의 묶음이 붙는 데이터 (JSON)
├─ entrypoints/                    # WXT bundle input 경계, route 트리가 아님
│  ├─ background.ts                # extension runtime entrypoint
│  ├─ content.ts                   # content script entrypoint. 필요할 때만 만든다
│  └─ <ui_entry>/                  # UI surface. popup, options, sidepanel, newtab 가운데 쓰는 것만 둔다
│     ├─ index.html
│     ├─ main.tsx
│     └─ style.css                 # 프레임워크가 만든 전역 스타일. main.tsx가 가져온다
├─ core/
│  ├─ config/                      # 파일은 필요해지면 만든다
│  ├─ infra/
│  │  ├─ ProcessBridgeContract.ts  # process bridge의 channel과 메시지의 모양
│  │  ├─ ProcessBridgeClient.ts    # 화면 쪽 끝
│  │  └─ ProcessBridgeHost.ts      # background 쪽 끝
│  ├─ localization/
│  │  └─ Strings.ts                # 사용자에게 보이는 문자열
│  └─ services/
│     └─ CsvParser.ts              # 표의 CSV를 읽는 파서
├─ define/                         # 주인이 하나로 정해지지 않는 자료형
│  └─ <Subject>Types.ts            # 주제별로 나눈다
├─ design/
│  └─ GlobalDesign.global.tsx
├─ managers/
│  ├─ Manager.ts                   # 모든 Manager의 뿌리 클래스
│  ├─ ManagerTypes.ts              # Manager 유형
│  ├─ data/                        # 데이터 Manager
│  │  ├─ DataTableManager.ts
│  │  ├─ DataTableRecord.ts
│  │  ├─ DataTableRow.ts
│  │  ├─ DataTable.ts
│  │  ├─ JsonDataManager.ts
│  │  └─ <data_name>/
│  │     ├─ <DataName>DataManager.ts
│  │     ├─ <DataName>Row.ts       # 표일 때
│  │     └─ <DataName>DataTypes.ts # 묶음 데이터일 때
│  ├─ helper/                      # 헬퍼형 Manager (필요해지면 만든다)
│  │  └─ <role>/
│  │     └─ <Role>HelperManager.ts
│  ├─ process_bridge/              # background에서 돌고 화면이 부르는 Manager (8-8)
│  │  ├─ ProcessBridgeManager.ts   # 뿌리 클래스
│  │  ├─ ProcessBridgeManagerMap.ts # 등록 목록
│  │  ├─ ProcessBridgeCall.ts      # 받은 호출을 등록된 Manager에 넘기는 함수
│  │  ├─ ProcessBridgeRemote.ts    # 화면 쪽에서 쓰는 대리 객체와 이벤트 구독
│  │  ├─ RegisterProcessBridge.ts  # background 쪽에서 길을 잇는 함수
│  │  └─ <manager_name>/
│  │     ├─ <ManagerName>.ts
│  │     └─ <ManagerName>Types.ts
│  └─ <manager_name>/
│     ├─ <ManagerName>.ts
│     └─ <ManagerName>Types.ts
└─ panels/
   ├─ Action.ts                     # Action의 상위 클래스와 묶는 도구 (13절)
   ├─ ActionTypes.ts                # Action의 결과, 공통 실패, Context의 자료형
   ├─ base/
   │  └─ <BasePanelName>/
   │     ├─ <BasePanelName>.tsx
   │     ├─ <BasePanelName>.css               # Panel 전체의 배치 (필요할 때만)
   │     ├─ <BasePanelName>Interface.ts
   │     ├─ controller/
   │     │  ├─ <BasePanelName>Controller.ts
   │     │  ├─ <BasePanelName>UIState.ts     # 상태를 기록하는 setter 묶음 UIStateEdit (13절)
   │     │  ├─ <BasePanelName>Types.ts
   │     │  ├─ <BasePanelName>ActionMap.ts   # Action 등록표 (13절)
   │     │  ├─ <BasePanelName><Responsibility>.ts   # 필요할 때만 두는 보조 파일
   │     │  ├─ state/
   │     │  │  ├─ <BasePanelName>State.ts    # Panel의 상태: Section 상태의 조립과 Panel 자체의 칸 (13절)
   │     │  │  └─ <SectionName>State.ts      # 기억할 것이 있는 Section마다 하나
   │     │  └─ actions/
   │     │     └─ <area>/                    # 그 화면의 기능 영역 (소문자와 밑줄)
   │     │        └─ <VerbObjectAction>.ts   # 동사 하나에 하나 (CreateProjectAction)
   │     └─ sections/
   │        ├─ <SectionName>/
   │        │  ├─ <SectionName>.tsx
   │        │  ├─ <SectionName>.css                 # 이 Section과 그 Fragment의 모양 (필요할 때만)
   │        │  └─ fragments/
   │        │     └─ <FragmentName>.tsx
   │        └─ <TabGroupName>/
   │           ├─ TabSelectorSection/
   │           │  └─ TabSelectorSection.tsx
   │           ├─ TabViewportSection/
   │           │  └─ TabViewportSection.tsx
   │           └─ tab_fragments/
   │              ├─ <TabASection>.tsx
   │              └─ <TabBSection>.tsx
   └─ layered/
      └─ <LayeredPanelName>/
         ├─ <LayeredPanelName>.tsx
         ├─ <LayeredPanelName>.css            # Panel 전체의 배치 (필요할 때만)
         ├─ <LayeredPanelName>Interface.ts
         ├─ controller/
         │  ├─ <LayeredPanelName>Controller.ts
         │  ├─ <LayeredPanelName>UIState.ts
         │  ├─ <LayeredPanelName>Types.ts
         │  ├─ <LayeredPanelName>ActionMap.ts
         │  ├─ state/
         │  │  ├─ <LayeredPanelName>State.ts
         │  │  └─ <SectionName>State.ts
         │  └─ actions/
         │     └─ <area>/
         │        └─ <VerbObjectAction>.ts
         └─ sections/
            └─ <SectionName>/
               ├─ <SectionName>.tsx
               ├─ <SectionName>.css                 # 이 Section과 그 Fragment의 모양 (필요할 때만)
               └─ fragments/
                  └─ <FragmentName>.tsx
```

## 7) App-Level 구조
- WXT에서 app-level UI 경계는 현재 활성 UI surface 하나를 뜻한다.
- UI surface는 보통 `popup`, `options`, `sidepanel`, 또는 content script가 만든 user-facing mount root다.
- 각 UI surface는 아래 세 책임만 가진다.
- 현재 surface의 `BasePanel` bootstrap
- 현재 surface 내부의 `BasePanel` 전환
- 전역 shell 유지

- `popup -> options` 같은 surface 자체 변경은 `AppNavigator`가 아니라 extension runtime과 브라우저 동작의 영역이다.
- `LayeredPanel` open/close는 app-level route가 아니라 현재 `BasePanel` 내부 책임이다.
- `AppShell`은 같은 UI surface 안에서 유지되는 전역 셸이다.
- `AppNavigator`는 현재 UI surface 안에서의 `BasePanel` 전환 진입점이다.
- `PanelLayerHost`는 현재 `BasePanel`이 소유한 layered stack를 그리는 host이며, extension entrypoint 자체를 바꾸지 않는다.
- 기본 흐름은 아래와 같다.

```text
UI Entry main.tsx
-> AppShell
-> BasePanel mount
-> Section Event
-> UIStateEdit의 setter 또는 Action (BasePanel Controller가 내놓은 것)
-> BasePanel Controller (기록된 상태를 보관하고, Action의 화면 요청을 받는다)
-> if same BasePanel:
   state change or layered panel update
-> if BasePanel change required:
   current BasePanel cleanup / close completion
   -> AppNavigator
   -> next BasePanel mount in same UI surface
```

### 7-1) `/src/entrypoints`
- 경로: `src/entrypoints/`
- 역할: WXT가 번들 입력으로 사용하는 얇은 진입 레이어다.
- `popup/`, `options/`, `sidepanel/`, `newtab/`은 HTML UI entrypoint 디렉터리다.
- `background.ts`, `content.ts`는 extension runtime entrypoint다.
- 모든 entrypoint를 미리 다 만들 필요는 없고, 프로젝트가 실제로 사용하는 entrypoint만 생성한다. 프레임워크 초기화를 켜고 새 폴더에 만든 프로젝트는 만든 직후에 `background.ts`와 UI entrypoint 하나만 있다.
- `main.tsx`는 `AppShell`과 현재 surface의 `BasePanel` root만 연결하는 얇은 bootstrap이어야 한다. 첫 `BasePanel`은 `main.tsx`가 골라 `AppShell`의 자식으로 넣는다. `AppShell`은 Panel을 가져오지 않는다.
- `background.ts`, `content.ts`는 entrypoint 정의와 `main` 시작점 연결만 담당한다. 앱의 로직을 두지 않는다. 받은 요청은 `Manager`나 `core`에 넘기고 여기서는 연결만 한다.
- 금지: `src/entrypoints/`에 제품 로직, Panel 비즈니스 로직, 장문의 UI 조립을 직접 누적하는 구조
- 금지: WXT entrypoint를 웹앱 route 트리처럼 깊게 중첩하는 구조

### 7-2) `/src/app/navigation`
- 경로: `src/app/navigation/`
- 역할: 현재 UI surface 안에서 app-level `BasePanel` 전환을 담당하는 navigation 계층이다.
- 기준 파일: `AppNavigator.ts`
- 허용: surface 내부 `BasePanel` 교체, navigation intent 처리, route-like state 보조 코드
- 금지: `LayeredPanel` open/close, Section 비즈니스 로직 소유
- 기본 구조에서는 `AppNavigator.ts` 1개 파일로 시작한다.
- 시작 코드의 `AppNavigator`는 빈 틀이다. 처음 쓰게 될 때 채운다.
- `BasePanel` 전환은 `BasePanel Controller -> AppNavigator -> next BasePanel mount` 흐름을 따른다.

### 7-3) `/src/app/shell`
- 경로: `src/app/shell/`
- 역할: 현재 UI surface의 전역 shell과 root viewport 성격의 시각 껍데기를 둔다.
- 기준 파일: `AppShell.tsx`
- 허용: provider 연결, 전역 스타일 연결, 현재 `BasePanel`이 들어오는 루트 셸 구성
- 시작 코드의 `AppShell`은 자식이 없을 때 자리 표시를 그린다. 첫 `BasePanel`을 넣으면 자리 표시는 보이지 않는다.
- 금지: Panel 비즈니스 로직, `LayeredPanel` 상태 소유, Panel import

### 7-4) `/src/app/panel_layer`
- 경로: `src/app/panel_layer/`
- 역할: 현재 `BasePanel`이 연 `LayeredPanel` stack을 실제로 렌더링하는 공용 host 계층이다.
- 기준 파일: `PanelLayerHost.tsx`, `PanelLayerTypes.ts`
- 허용: layered stack 렌더링, backdrop, enter/exit 애니메이션 연결, completion 통지, focus/dismiss 연결, anchor 위치 보정
- `PanelLayerTypes.ts`는 layered stack의 자료형(`LayeredPanelPhase`, `LayeredCloseReason`, `LayeredPanelEntry`)을 선언한다. Panel마다 다시 선언하지 않고 여기서 가져다 쓴다.
- 시작 코드의 `PanelLayerHost`는 받은 것을 그대로 그리는 빈 틀이다. 처음 쓰게 될 때 채운다.
- 금지: app-level surface 판단, Panel 도메인 의미 소유
- 상세 계약은 `ARCHITECTURE_RULES_PANEL_LAYER_WXT_V1.md`를 따른다.

## 8) Core / Design / Managers / Define 경계
### 8-1) `/core`
- 경로: `src/core/`
- 역할: 전역 공통 설정, 외부 연동 구현, 시작 코드가 넣어 둔 공통 코드를 담는다.
- 주요 하위 단위:
- `config/`: 환경값, 런타임 프로파일, feature flag, 정책성 상수. 시작 코드는 폴더만 넣는다. 파일은 필요해지면 만든다.
- `infra/`: API client, storage adapter, auth adapter, browser/chrome API wrapper, 외부 SDK 연동. 시작 코드가 넣어 둔 process bridge의 계약과 양쪽 끝(`ProcessBridgeContract.ts`, `ProcessBridgeClient.ts`, `ProcessBridgeHost.ts`)도 여기에 있다.
- `localization/`: 사용자에게 보이는 문자열과 locale 규칙. 문자열은 `Strings.ts`에 묶음별로 적고, 필요한 항목을 이 파일에 더한다. `index.html`의 `<title>`과 manifest에 들어가는 확장 이름처럼 코드가 읽을 수 없는 자리의 문자열은 그 자리에 둔다.
- `services/`: 시작 코드가 공통 코드를 넣는 자리. 현 버전에서 들어 있는 것은 표의 CSV를 읽는 `CsvParser.ts`다 (쓰는 법은 8-4). 앱을 만들면서 여기에 더하지 않는다. 들어 있는 코드는 달리 방법이 없을 때만 고치고, 기능을 더하려고 고치지 않는다. 고쳤으면 이유를 보고한다.
- 금지: 특정 Panel 전용 상태, 특정 Panel 전용 시각 로직, 특정 Section 전용 정책
- 허용: `managers -> core`. Panel 쪽에서는 Controller와 Action이 `core/config`와 `core/localization`을 가져올 수 있다. `core`의 그 밖의 것은 Action이 Manager를 거쳐 쓴다. Panel root 파일, Section, Fragment는 `core`를 가져오지 않는다.
- 금지: `core -> panels`
- 금지: `core -> managers`
- `popup`, `options`, `sidepanel`, `newtab`, `background`, `content` 같은 surface/profile의 차이를 다루는 코드가 필요해지면 `src/core/config/`에 파일을 만들어 한곳에서 관리한다.
- 금지: `main.tsx`, `background.ts`, `content.ts`, `AppShell`, Panel root 파일, `Section`, `Controller`에 환경 분기를 흩뿌리는 패턴

### 8-2) `/design`
- 경로: `src/design/`
- 역할: 전역 디자인 SSOT를 담는 레이어다.
- 기준 파일: `src/design/GlobalDesign.global.tsx`
- 허용: 디자인 토큰, 전역 스타일, CSS variable mapping, theme 보조 함수
- 금지: Panel 전용 JSX, Section 전용 상태, 비즈니스 로직

### 8-3) `/managers`
- 경로: `src/managers/`
- 역할: Panel과 무관하게 성립하는 비시각 로직, 공용 상태, 외부 연동 orchestration, 기준 데이터를 관리한다.
- 만드는 기준은 공용 코어 문서의 Manager 규칙을 따른다.
- 필수: 모든 Manager는 `Manager`(`src/managers/Manager.ts`)를 상속하고, `Type`에 `ManagerType`(`src/managers/ManagerTypes.ts`)의 유형 하나를 적는다.
- `ManagerType`의 값은 기준 데이터형 `ReferenceData`, 보관형 `Keeper`, 외부 연동형 `Integration`, 규칙형 `Rule`, 지휘형 `Conductor`, 헬퍼형 `Helper`, 명령형 `Command`다. 명령형은 밖에서 명령으로 앱을 부르는 길이 시작 코드에 들어 있을 때만 쓴다. 이 프로젝트의 시작 코드에는 그 길이 없으므로 쓰지 않는다.
- 헬퍼형 Manager는 `src/managers/helper/<role>/<Role>HelperManager.ts`에 둔다. `helper`는 다른 Manager의 폴더 이름으로 쓰지 않는다.
- Manager는 클래스마다 인스턴스 하나만 둔다. `<ManagerName>.GetInstance()`로 얻고 `new`로 만들지 않는다. Manager가 다른 Manager를 쓸 때도 같다. 생성자는 인자를 받지 않는다.
- UI surface 하나하나, `background`, content script는 서로 다른 실행 환경이라 Manager의 인스턴스가 따로 생긴다. popup이 닫히면 그 안의 Manager가 가진 상태도 사라진다. Chrome에서는 `background`도 쉬는 동안 내려갔다가 다시 뜨므로 그 안의 상태가 남아 있다고 보지 않는다.
- Manager의 데이터 자료형(Manager가 내놓는 것과 Manager가 가진 상태의 타입)은 그 Manager 폴더의 `<ManagerName>Types.ts`에 둔다. `<ManagerName>State.ts`는 두지 않는다. 데이터 Manager는 8-4의 파일 구성을 따른다. `<ManagerName>Types.ts`에 둘 수 있는 것과 없는 것은 14-21을 따른다.
- 금지: Panel 조립 코드, Section JSX, 어느 유형에도 해당하지 않는 임시 로직
- Manager는 아래 순서로 만든다.
1. 맡길 책임이 공용 코어 문서의 유형 가운데 무엇인지 먼저 정한다. 정해지지 않으면 Manager로 만들지 않는다. 기준 데이터형이면 아래 2 ~ 3번 대신 8-4의 순서를 따른다. 헬퍼형이면 2번의 경로 대신 위에 적은 헬퍼형의 경로를 쓴다. background에서 돌면서 화면이 부르는 Manager면 유형이 무엇이든 자리는 `src/managers/process_bridge/`이고, 2번과 6번 대신 8-8의 순서를 따른다. 나머지 번호는 그대로 지킨다.
2. `src/managers/<manager_name>/<ManagerName>.ts`에 `Manager`를 상속한 클래스를 만들고 `Type`에 그 유형을 적는다.
3. Manager가 받고 돌려주는 데이터 자료형은 `<ManagerName>Types.ts`에 선언한다. Panel의 `Types`를 가져다 쓰지 않는다.
4. Panel 안의 파일을 참조하지 않고 화면을 고치지 않는다. Manager가 돌려준 값을 Panel의 상태에 담는 것은 Panel 쪽의 일이다. Action이 UIStateEdit로 기록한다.
5. 외부 연동의 구현은 `src/core/infra/`에 두고, Manager는 앱 내부의 흐름을 다룬다.
6. 쓰는 쪽은 `<ManagerName>.GetInstance()`로 얻어 부른다. 부를 수 있는 쪽은 `Action`, 다른 `Manager`, `background.ts`, `content.ts`다.
7. 작업을 마칠 때 무엇을 넣었고 왜 만들었는지 사용자에게 보고한다 (공용 코어 문서의 Manager 규칙).

### 8-4) `/managers/data`
- 경로: `src/managers/data/`
- 역할: 기준 데이터를 읽어 들고 있으면서 조회하게 해 주는 데이터 Manager를 둔다.
- `data`는 다른 Manager의 폴더 이름으로 쓰지 않는다.
- 데이터의 모양으로 가른다. 원본 파일의 형식으로 가르지 않는다.
- 행과 열로 된 표는 `DataTableManager`를 상속한 Manager가 맡는다. 표 하나에 Manager 하나를 두고, `TableName`과 `ReadRows`를 적는다.
- 키 하나에 값의 묶음(목록, 중첩된 값)이 붙는 데이터는 묶음 데이터라고 부르고, `JsonDataManager`를 상속한 Manager가 맡는다. 파일 하나에 Manager 하나를 두고, `DataName`과 `ReadSource`를 적는다.
- 표의 행은 `DataTableRow`를 상속한 클래스로 만들고 열을 필드로 적는다. 생성자에서 `DataTableRecord`의 `ReadText`, `ReadNumber`, `ReadFlag`로 열을 읽는다.
- `DataTable`은 표마다 상속하지 않는다.
- 데이터 파일은 `src/assets/text_data/` 아래에 둔다. 표는 `table/`에 CSV로, 묶음 데이터는 `json_data/`에 JSON으로 둔다.
- 데이터 파일은 `@/assets/text_data/...` 경로로 import한다. CSV는 경로 끝에 `?raw`를 붙여 글자 그대로 가져오고, `CsvParser`(`src/core/services/CsvParser.ts`)의 `ParseCsvRecords`로 읽어 `RecordsFrom`에 넘긴다.
- `src/assets/`는 WXT가 빌드에 넣는 자산 폴더이기도 하다. 데이터 파일은 그 안의 `text_data/`에만 둔다.
- 묶음 데이터의 파일은 키마다 객체 하나를 둔 JSON이다. 객체 하나의 타입을 선언하고, import한 JSON을 `ReadSource`에서 돌려준다. 파일의 값이 그 타입과 다르면 타입 검사에서 걸린다. 파일에만 있는 키는 걸리지 않는다.
- 표의 칸에 묶음 데이터의 키를 적어 표와 묶음 데이터를 연결할 수 있다.
- 데이터 Manager는 `GetInstance()`로 얻는다. Manager 클래스마다 하나다.
- 허용: `Action`, 다른 `Manager`, `background.ts`, `content.ts`에서 호출, 조회에 필요한 가공 결과 보관
- 금지: Panel root 파일, `Section`, `Controller`에서 직접 호출, 자기 데이터 파일을 읽는 것 말고의 외부 호출, 데이터 변경
- 표 하나를 더할 때는 아래 순서로 한다.
1. `src/assets/text_data/table/`에 CSV 파일을 둔다. 첫 줄은 열 이름이고, 행을 가리키는 키 열을 하나 둔다.
2. `src/managers/data/<data_name>/<DataName>Row.ts`에 `DataTableRow`를 상속한 행 클래스를 만든다. 열을 필드로 적고 생성자에서 읽는다. 키 열은 `super(...)`에 넘긴다.
3. 같은 폴더의 `<DataName>DataManager.ts`에 `DataTableManager`를 상속한 Manager를 만든다. `TableName`을 적고 `ReadRows`에서 파일을 행으로 바꾼다.
- 묶음 데이터 하나를 더할 때는 아래 순서로 한다.
1. `src/assets/text_data/json_data/`에 JSON 파일을 둔다. 맨 바깥은 키마다 객체 하나를 둔 객체다.
2. `src/managers/data/<data_name>/<DataName>DataTypes.ts`에 객체 하나의 타입을 선언한다.
3. 같은 폴더의 `<DataName>DataManager.ts`에 `JsonDataManager`를 상속한 Manager를 만든다. `DataName`을 적고 `ReadSource`에서 import한 JSON을 돌려준다.
- 읽을 때는 `GetInstance()`로 얻는다. 표는 `Table`의 `Get`, `Find`, `Has`, `Rows`, `Keys`로, 묶음 데이터는 Manager의 `Get`, `Find`, `Has`, `Keys`로 읽는다. `Get`은 없는 키면 멈추고 `Find`는 null을 돌려준다.
- 값이 빠졌거나 형식이 틀린 표의 칸은 처음 읽을 때 표, 행, 열을 알리며 멈춘다. 빈 칸을 허용하는 열은 `ReadOptionalText`, `ReadOptionalNumber`, `ReadOptionalFlag`로 읽는다.
- 파일은 처음 쓰일 때 한 번 읽는다. 읽다가 멈췄으면 다음에 쓰일 때 다시 읽는다. `ReadFlag`는 `true`, `false`, `1`, `0`을 받고 대소문자를 가리지 않는다. CSV에서 칸이 모두 빈 줄은 건너뛰고, 칸이 모자란 줄은 빈 칸으로 채운다.

### 8-5) `/define`
- 경로: `src/define/`
- 역할: 주인이 하나로 정해지지 않는 데이터 자료형과 고정된 정의를 모은다. 두는 기준은 공용 코어 문서의 `define` 경계를 따른다.
- Panel이 밖에 내놓는 입력과 결과의 자료형은 `define`에 두지 않는다. 그 Panel의 `Interface` 파일을 권장한다.
- 파일은 주제별로 나누고 `<Subject>Types.ts`로 이름 짓는다.
- 허용: 타입 선언, enum(enum 대신 쓰는 상수 객체 포함), 식별자나 키처럼 뜻이 고정된 상수
- 금지: 함수, JSX, 다른 계층 import, 바꿀 수 있는 설정 값과 정책성 상수(`src/core/config/`에 둔다), 사용자에게 보이는 문자열(`src/core/localization/`에 둔다)

### 8-6) Manager 예시
규칙형 Manager다. import는 줄였다.

```ts
// src/managers/cart_rule_manager/CartRuleManagerTypes.ts
export type CartLine = {
    UnitPrice: number;
    Count: number;
};

// src/managers/cart_rule_manager/CartRuleManager.ts
export class CartRuleManager extends Manager
{
    public readonly Type = ManagerType.Rule;

    // 어디서 물어도 같은 합계다.
    public Total(Lines: CartLine[]): number
    {
        return Lines.reduce((Sum, Line) => Sum + Line.UnitPrice * Line.Count, 0);
    }
}

// Action에서
const Total = CartRuleManager.GetInstance().Total(Lines);
```

### 8-7) 데이터 Manager 예시
몬스터 표의 `DropTid` 칸이 드롭 묶음 데이터의 키를 가리킨다. 데이터 파일을 가져오는 줄 말고의 import는 줄였다.

`src/assets/text_data/table/monsters.csv`

```text
Id,Name,Level,DropTid
dragon,Dragon,50,drop_rare
```

`src/assets/text_data/json_data/drops.json`

```json
{
  "drop_rare": { "Items": ["gem", "seed"], "Gold": [10, 50] }
}
```

```ts
// src/managers/data/monster/MonsterRow.ts
export class MonsterRow extends DataTableRow
{
    public readonly Name: string;
    public readonly Level: number;
    // 이 몬스터가 쓰는 드롭 데이터의 키.
    public readonly DropTid: string;

    public constructor(Source: DataTableRecord)
    {
        super(Source.ReadText('Id'));
        this.Name = Source.ReadText('Name');
        this.Level = Source.ReadNumber('Level');
        this.DropTid = Source.ReadText('DropTid');
    }
}

// src/managers/data/monster/MonsterDataManager.ts
import MonstersCsv from '@/assets/text_data/table/monsters.csv?raw';

export class MonsterDataManager extends DataTableManager<MonsterRow>
{
    protected readonly TableName = 'monsters';

    protected ReadRows(): MonsterRow[]
    {
        return this.RecordsFrom(ParseCsvRecords(MonstersCsv)).map((Source) => new MonsterRow(Source));
    }
}

// src/managers/data/drop/DropDataTypes.ts
export type DropInfo = {
    Items: string[];
    Gold: number[];
};

// src/managers/data/drop/DropDataManager.ts
import Drops from '@/assets/text_data/json_data/drops.json';

export class DropDataManager extends JsonDataManager<DropInfo>
{
    protected readonly DataName = 'drops';

    protected ReadSource(): Record<string, DropInfo>
    {
        return Drops;
    }
}

// Action에서
const Monster = MonsterDataManager.GetInstance().Table.Get('dragon');
const Drop = DropDataManager.GetInstance().Get(Monster.DropTid);
```

### 8-8) `/managers/process_bridge`
- 경로: `src/managers/process_bridge/`
- 역할: background에서 돌면서 화면이 부르는 Manager를 둔다. 화면(popup 등)이 닫혀도 이어져야 하는 일과 background에서만 할 수 있는 일이 여기에 온다.
- 이 절에서 화면은 확장의 페이지(popup, options, sidepanel, newtab)를 말한다. content script가 웹 페이지 안에 띄운 화면은 content script로 본다.
- 화면과 background는 서로 다른 실행 환경이다. 화면 쪽 코드가 이 폴더의 Manager를 `GetInstance()`로 얻으면 background의 것이 아닌 다른 인스턴스다 (8-3). 시작 코드가 넣어 둔 process bridge를 거쳐 부른다.
- 시작 코드가 넣어 둔 파일은 다섯이다. `ProcessBridgeManager.ts`(뿌리 클래스), `ProcessBridgeManagerMap.ts`(등록 목록), `ProcessBridgeCall.ts`(받은 호출을 등록된 Manager에 넘기는 함수), `ProcessBridgeRemote.ts`(화면 쪽에서 쓰는 대리 객체와 이벤트 구독), `RegisterProcessBridge.ts`(background 쪽에서 길을 잇는 함수). 이 가운데 앱을 만들면서 고치는 것은 등록 목록 하나다. 나머지 넷과 `src/core/infra/`의 `ProcessBridgeContract.ts`, `ProcessBridgeClient.ts`, `ProcessBridgeHost.ts`는 시작 코드가 넣어 둔 대로 둔다. 들어 있는 코드는 달리 방법이 없을 때만 고치고, 기능을 더하려고 고치지 않는다. 고쳤으면 이유를 보고한다.
- 길은 `background.ts`가 `main`에서 `RegisterProcessBridge()`를 불러 잇는다. 프레임워크 초기화를 켜고 새 폴더에 만든 프로젝트에는 이 호출이 들어 있다. `background.ts`를 직접 만들 때는 이 호출을 넣는다.
- `process_bridge`는 다른 Manager의 폴더 이름으로 쓰지 않는다.
- 화면이 부를 Manager만 여기에 둔다. background에서 돌더라도 화면이 직접 부르지 않는 Manager는 유형에 따른 자리(`src/managers/<manager_name>/`, `data/`, `helper/`)에 두고, 여기의 Manager나 `background.ts`가 `GetInstance()`로 얻어 쓴다.
- background의 Manager 하나를 더할 때는 아래 순서로 한다.
1. `src/managers/process_bridge/<manager_name>/<ManagerName>.ts`에 `ProcessBridgeManager`를 상속한 클래스를 만들고 `Type`에 유형을 적는다. 화면이 시킨 background의 일을 처리하는 것이 전부이면 외부 호출이 하나뿐이어도 외부 연동형(`Integration`)으로 적는다. 화면이 background에 닿는 길이 이것 하나이기 때문이다.
2. 화면이 부를 수 있는 메서드의 이름을 `Exposed`에 `as const`로 적는다. 여기에 없는 메서드는 화면에서 부를 수 없다.
3. `ProcessBridgeManagerMap.ts`에 import 한 줄을 더하고, 목록에 클래스 이름을 키로 한 항목 하나를 더한다. 목록에 없는 Manager는 화면에서 닿지 않는다.
4. 화면 쪽에서는 `RemoteManagerOf('<ManagerName>')`(`ProcessBridgeRemote.ts`)로 대리 객체를 얻어 부른다. 부를 수 있는 쪽은 `Action`, 화면 쪽에서 도는 다른 `Manager`다. 결과는 모두 Promise로 온다.
- Manager의 인스턴스는 화면이 처음 부를 때 만들어진다. 그 안의 상태는 8-3대로 다음 호출까지 남아 있다고 보지 않는다.
- 주고받는 값은 JSON으로 옮길 수 있는 데이터여야 한다. 함수와 클래스 인스턴스는 넘기지 않는다.
- `undefined`는 건너가지 않는다고 본다. 인자의 끝에 붙은 것은 빠진다 (적지 않은 것과 같다). Chrome에서는 인자의 중간이나 배열 안의 것이 `null`로 도착하고, 객체에서는 그 키가 빠진다. 없을 수 있는 값은 받는 쪽이 `undefined`와 `null`을 같게 다룬다.
- background에서 화면으로 알릴 일은 이 폴더의 Manager가 `Emit(이벤트 이름, 내용)`으로 보낸다. 이벤트는 열려 있는 화면에 간다. 열려 있는 화면이 없으면 아무도 받지 않는다. 다른 자리의 Manager는 이 폴더의 Manager를 거쳐 알린다.
- 화면 쪽에서는 Controller나 화면 쪽의 Manager가 `SubscribeRemoteEvent`(`ProcessBridgeRemote.ts`)로 듣는다. 이 함수는 듣기를 멈추는 함수를 돌려준다. Controller가 들은 내용은 묶인 Action에 넘기고, 이어서 화면에 보일 값을 정하는 Action을 부른다.
- 이벤트 이름은 양쪽이 함께 쓰는 고정된 이름이므로 `src/define/`에 둔다. 내용의 자료형은 보내는 Manager의 `<ManagerName>Types.ts`에 두고, 화면 쪽은 타입으로만 가져온다.
- content script는 이 길을 쓸 수 없다. 웹 페이지 안에서 도는 코드라서 그 호출은 거절된다. content script가 background에 일을 시키는 길은 이 문서가 아직 정하지 않았다. 필요해지면 만들기 전에 사용자에게 묻는다.
- 금지: 화면 쪽 파일에서 이 폴더의 Manager 클래스를 값으로 import하는 것(타입만 가져올 수 있다), 화면과 background 사이에 `browser.runtime`의 메시지를 직접 써서 다른 길을 만드는 것

## 9) `/panels` 경계
- 경로: `src/panels/`
- 역할: 사용자와 직접 만나는 화면 구현의 주 경계다.
- `base/`는 현재 UI surface 안에서 독립 전환되는 패널만 둔다.
- `layered/`는 오버레이 전용 패널만 둔다.
- `background.ts` 자체는 `BasePanel`이 아니다.
- `content.ts`가 UI를 띄우더라도, 실제 사용자 화면은 `src/panels/` 아래 `BasePanel`로 분리한다.
- 금지: 한 Panel 내부 구현을 다른 Panel에서 직접 끌어다 쓰는 패턴
- 기본 구조에 `shared/`를 미리 두지 않는다.
- 실제 반복이 검증된 경우에만 별도 공용 시각 조각 경로를 예외적으로 추가할 수 있다.

## 10) BasePanel 규칙
- 경로: `src/panels/base/<BasePanelName>/`
- 각 `BasePanel`은 최소한 `<BasePanelName>.tsx`, `controller/`, `sections/`를 가진다.
- `<BasePanelName>.tsx`는 해당 `BasePanel`의 최종 화면 셸이자 Section 조립 지점이다.
- `<BasePanelName>.tsx`는 `Controller`가 내려준 상태와 고정 글자, UIStateEdit, 묶인 Action, `LayeredPanel`에 넘길 `Bindings`(Controller가 만든 것과 layered stack 항목의 함수)만 사용한다. UIStateEdit와 묶인 Action은 Provider로 Section에 건네고, Section마다 그 Section의 상태를 props로 건넨다 (13절).
- `<BasePanelName>.tsx`는 Action 클래스, `Manager`, `core/infra`를 직접 호출하지 않는다.
- `<BasePanelName>.tsx`는 필요 시 자기 하위 `LayeredPanel` stack를 렌더하기 위해 `PanelLayerHost`를 사용할 수 있다.
- layered stack은 그 `BasePanel` 상태의 칸(Panel 자체의 칸)이고, Controller가 보관한다. 여닫는 것은 UIStateEdit로 기록한다. `<BasePanelName>.tsx`는 소유하지 않는다.
- popup/options/sidepanel 안에서 독립 화면처럼 전환되는 단위는 보통 독립 `BasePanel`로 본다.
- `BasePanel` 전환은 직접 entrypoint 파일을 건드리는 방식이 아니라 `Controller -> AppNavigator` 흐름으로 처리한다.
- `main.tsx`가 직접 Section을 조립하지 않는다.
- 웬만하면 각 `BasePanel` 옆에 `<BasePanelName>Interface.ts`를 두고 entry 입력과 공개 props shape를 분리하는 것을 권장한다.
- 어느 surface에서 열렸는지처럼 여러 Panel이 함께 쓰는 자료형은 `Interface` 파일이 아니라 `src/define/`에 둔다.

### 10-1) `BasePanel` 인터페이스 예시
```ts
import type { ExtensionEntrySurface } from '@/define/ExtensionEntryTypes';

export interface PopupHomeBasePanelEntryParams
{
    EntrySurface: ExtensionEntrySurface;
}

export interface PopupHomeBasePanelProps
{
    EntryParams: PopupHomeBasePanelEntryParams;
}
```

## 11) LayeredPanel 규칙
- 경로: `src/panels/layered/<LayeredPanelName>/`
- `LayeredPanel`은 `BasePanel` 위에 표시되는 오버레이 전용 패널이다.
- `LayeredPanel`은 route 대상이 아니다.
- `LayeredPanel`은 현재 활성 `BasePanel`의 layered stack 항목으로만 열리고 닫힌다.
- 하나의 `LayeredPanel` 구현은 여러 `BasePanel`에서 재사용할 수 있다.
- `LayeredPanel`은 특정 `BasePanel`에 강결합하지 않는다.
- 각 `LayeredPanel`은 최소한 `<LayeredPanelName>.tsx`, `controller/`, `sections/`를 가진다.
- 의미 있는 modal, drawer, popup, confirm, side sheet는 기본적으로 `LayeredPanel`로 분리한다. 가르는 기준은 19절을 따른다.
- tooltip, dropdown, hover card, toast, 간단한 context menu 같은 초경량 부유 UI는 반드시 `LayeredPanel`로 강제하지 않는다.
- `LayeredPanel` stack 내부에는 여러 패널이 쌓일 수 있다.
- 다만 기본 UX에서는 1~2단 중첩을 권장하고, 3단 이상은 예외 케이스로 본다.
- `LayeredPanel`은 상위 `BasePanel`이 제공한 공개 함수 계약 또는 결과 이벤트 구독 지점을 통해 부모 문맥과 연결될 수 있다.
- 다만 특정 `BasePanel Controller`의 내부 상태나 내부 구현 세부를 직접 참조하지 않는다.
- 기본 통신 패턴은 `Payload`, `OnComplete(Result)`, `OnRequestClose(Reason)`로 잡는다.
- 특정 `BasePanel`과 짝지어진 전용 `LayeredPanel`은 상위가 주입한 공개 함수를 직접 호출하는 방식을 기본으로 한다.
- 여러 `BasePanel`에서 재사용하는 공용 `LayeredPanel`도 가능하면 표준 `Payload`/`Result` 계약으로 처리한다.
- 연속적인 상태 보고가 필요한 경우에만 추가 결과 이벤트를 사용할 수 있다.
- 이벤트 버스는 `LayeredPanel -> BasePanel` 기본 패턴으로 두지 않는다.
- 중첩 layered 구조에서도 각 `LayeredPanel` 결과는 중간 `LayeredPanel`을 거치지 않고 현재 stack owner인 `BasePanel`로 직접 반환할 수 있다.
- 웬만하면 각 `LayeredPanel` 옆에 `<LayeredPanelName>Interface.ts`를 두고 `Payload`, `Result`, `Bindings`를 분리하는 것을 권장한다.

### 11-1) `LayeredPanel` 인터페이스 예시
```ts
import type { LayeredCloseReason } from '@/app/panel_layer/PanelLayerTypes';

export interface ConfirmLayeredPanelPayload
{
    Title: string;
    Message: string;
}

export interface ConfirmLayeredPanelBindings
{
    OnComplete: () => void;
    OnRequestClose: (Reason: LayeredCloseReason) => void;
}
```
- 확인은 `OnComplete()`, 취소는 `OnRequestClose('cancel')`로 알린다. 확인 창처럼 돌려줄 값이 없으면 `Result` 자료형은 두지 않는다.
- `LayeredPanel`의 버튼이 답을 보내는 것도 그 Panel의 Action이 한다. Action은 화면 요청(`Complete`, `RequestClose`)을 하고, 그 Panel의 Controller가 그 요청을 자기가 받은 `Bindings`의 `OnComplete`, `OnRequestClose`로 잇는다. 기억할 것이 없는 `LayeredPanel`은 `state/`와 UIState 파일을 두지 않는다. Context의 상태 읽기는 받은 `Payload`를 돌려주고, UIStateEdit 자리에는 빈 묶음(`Record<string, never>`)을 둔다. 이때 Context의 자료형은 Types에 둔다. root와 Section은 받은 `Payload`의 칸을 그대로 그린다.

## 12) Section / Fragment / Tab 규칙
- 경로: `src/panels/base/<BasePanelName>/sections/<SectionName>/`
- 기본 파일:
- `<SectionName>.tsx`
- 필요 시 `fragments/*.tsx`
- `<SectionName>.tsx`는 실제 JSX 렌더링과 이벤트 바인딩을 담당한다.
- Section props 타입은 `<SectionName>.tsx` 안에 둔다.
- `<SectionName>ViewModel.ts`는 기본 생성하지 않는다.
- Section은 root가 건넨 자기 상태(`<SectionName>State`)를 props로 받아 칸의 값을 그대로 그린다. 계산하지 않는다 (공용 코어 문서 9절). 사용자 이벤트는 UIStateEdit의 setter나 그 Panel의 묶인 Action에 연결한다. UIStateEdit는 UIState 파일의 `Use<BasePanelName>UIStateEdit()`로, 묶인 Action은 등록표 파일의 `Use<BasePanelName>Actions()`로 얻는다 (13절).
- Fragment는 두 묶음을 얻지 않는다. 그 Section이 setter나 묶인 Action으로 만들어 건넨 함수를 부른다.
- Section은 Action 클래스, `Manager`, `core/infra`, browser API를 직접 호출하지 않는다. Controller의 다른 함수를 가져다 부르지 않는다.
- Section은 상태를 갖지 않는다. `useState`와 `useReducer`를 쓰지 않는다. 화면에 그리는 값이 아닌 DOM 다루기용 `useRef`(포커스 주기, 스크롤 위치 붙들기 등)는 상태가 아니고, 그것을 쓰는 `useEffect`를 둘 수 있다.
- Panel과 Section의 CSS는 그 파일 옆(`<BasePanelName>.css`, `<LayeredPanelName>.css`, `<SectionName>.css`)에 두고, 각 파일이 자기 CSS 파일을 가져온다. Fragment는 자기 Section의 CSS를 쓴다. CSS 파일에 적는 class 이름 앞에는 그 Panel이나 Section을 가리키는 이름을 붙인다(`.ToolNotice__card`).
- Section 폴더 안에서 `tsx`는 Section과 Fragment 파일에만 둔다.
- Section root에는 `data-ue-component`, `data-ue-root` 메타를 둔다.
- Tab, accordion, 조건부 Fragment 전환은 overlay가 아니라 Panel 내부 표시 조각이다.
- Panel 내부 상태에 따라 교체되는 탭 조각, Fragment, 조건부 Section은 `LayeredPanel`이 아니다.

## 13) Controller 규칙
- 경로: `src/panels/base/<BasePanelName>/controller/`
- 기준 파일:
- `<BasePanelName>Controller.ts`: 필수
- `<BasePanelName>UIState.ts`: 상태를 기록하는 setter 묶음(UIStateEdit). 상태가 있으면 둔다.
- `state/<BasePanelName>State.ts`, `state/<SectionName>State.ts`: 상태의 정의. 상태가 있으면 둔다.
- `<BasePanelName>Types.ts`: 표시용 타입, 상태의 칸에 담기는 자료형, 화면 요청의 모양이 있을 때
- `<BasePanelName>ActionMap.ts`: Action 등록표. Action이 있으면 둔다.
- `actions/<area>/*.ts`: Action 클래스. 동사 하나에 하나
- `<BasePanelName>Controller.ts`는 그 Panel의 상태와 Action을 관장한다. 상태: Panel 상태를 보관하고, 바꾸는 길을 UIStateEdit로 내놓고, 상태를 계산 없이 그대로 내려준다. Action: 등록표의 Action을 묶어 내놓고, 사용자 행동이 아닌 일은 Action을 불러 시작한다.
- Controller는 Manager를 부르지 않는다. 예외는 없다. Manager를 부르는 일은 모두 Action이 한다.
- Controller는 React 훅 함수로 만들고 `Use<BasePanelName>Controller`로 이름 짓는다. Panel root 파일이 이 함수를 불러 상태와 두 묶음(UIStateEdit, 묶인 Action)을 받는다.
- React는 훅 이름을 소문자 `use`로 시작하게 하지만 이 프로젝트는 4절의 `PascalCase`를 따른다. 그래서 린트는 이 함수를 훅으로 보지 않는다. 조건문, 반복문, 중첩 함수 안에서 부르지 않는 것은 린트가 잡아 주지 않으므로 직접 지킨다.
- `<BasePanelName>Types.ts`는 Panel이 쓰는 데이터 자료형을 모은다. 표시용 구조체, enum, 상태의 칸에 담기는 자료형(확인 결과 등)이 여기에 해당한다. 화면 요청의 모양(`<BasePanelName>Screen`)과, 필요하면 그 화면의 실패 까닭(`<BasePanelName>Problem`)도 여기에 둔다. 선언만 두고 함수는 두지 않는다. Panel 상태의 모양은 State 파일에 둔다.
- 상태: Controller는 `useState`로 Panel 상태 하나를 보관하고, 같은 값을 `useRef`에도 둔다. 상태를 바꾸는 함수(`Change`)는 하나이고 Controller 안에만 둔다. `Change`는 지금 상태로 다음 상태를 만드는 함수를 받아, 다음 상태를 먼저 `useRef`에 넣은 뒤 `useState`의 setter를 부른다. 그래서 기록한 바로 뒤에 상태를 읽어도 기록한 값이 나온다. 다음 상태가 지금 상태와 같은 객체면 다시 그리지 않는다.
- State 파일(`state/`)은 공용 코어 문서 11-2를 따른다. `<SectionName>State.ts`에는 그 Section의 상태 인터페이스(`<SectionName>State`)와 처음 값(`Initial<SectionName>State`)을, `<BasePanelName>State.ts`에는 Section 상태들과 Panel 자체의 칸을 모은 인터페이스(`<BasePanelName>State`)와 처음 값(`Initial<BasePanelName>State`)을 둔다. Panel 상태 안에서 Section 상태의 키는 그 Section의 이름이다. 함수는 두지 않는다.
- 이 플랫폼은 요소에 이름표를 붙이지 않는다. 칸의 묶음 이름은 그 요소를 가리키는 이름을 `PascalCase`로 짓는다 (`ProjectName`, `Remove`).
- UIStateEdit(`<BasePanelName>UIState.ts`): `Create<BasePanelName>UIStateEdit(Change)`가 setter 묶음을 만든다. setter 이름은 `Set`으로 시작한다. 묶음의 자료형(`<BasePanelName>UIStateEdit`), Section이 묶음을 얻는 React Context(`<BasePanelName>UIStateEditBundle`), `Use<BasePanelName>UIStateEdit()`, Action이 받는 Context의 자료형(`<BasePanelName>ActionContext`)도 이 파일에 둔다. Context의 자료형은 State와 UIStateEdit를 가리키므로 Types에 두지 않는다. Types는 State 파일과 UIState 파일을 가져오지 않는다.
- Action의 상위 클래스와 묶는 도구는 `src/panels/Action.ts`에, 그 자료형은 `src/panels/ActionTypes.ts`에 있다. 시작 코드가 넣어 둔 대로 둔다.
- `actions/<area>/<VerbObject>Action.ts`는 `Action`을 상속한 클래스 하나다. 입구는 `Run`이고 단계 함수는 private이다. 결과는 `Success(값)`이나 `Fail(까닭)`으로 돌려준다. 다른 Action을 가져와 부르지 않는다. 한 일에 Action이 여럿 필요하면 부르는 곳(Section의 처리 함수, root, Controller)이 묶인 Action을 차례로 부르고, 앞 Action은 `await`로 기다린다 (공용 코어 문서 11-1).
- 등록표(`<BasePanelName>ActionMap.ts`)는 그 Panel의 Action을 이름마다 하나씩 적은 객체 하나다 (`CreateProject: new CreateProjectAction()`). `actions/`의 영역 폴더마다 한 묶음으로 모아 적고, 묶음 앞에 폴더 이름을 주석으로 단다. 묶음의 자료형(`<BasePanelName>Actions`), Section이 묶음을 얻는 React Context(`<BasePanelName>ActionBundle`)와 `Use<BasePanelName>Actions()`도 이 파일에 둔다.
- Controller는 Context(`GetState`, `UIStateEdit`, `Screen`)를 만들어 `BindActions(등록표, Context)`로 묶는다. UIStateEdit와 묶음은 렌더할 때마다 다시 만들지 않는다. Context의 상태 읽기는 `useRef`에 둔 상태를 돌려준다.
- 화면 요청(`<BasePanelName>Screen`)에는 그 Panel의 상태를 바꾸는 것으로 끝나지 않는 것만 둔다. Controller가 채운다. 확인 창 같은 `LayeredPanel`을 layered stack에 넣고(UIStateEdit) 그 답을 Action에 돌려준다. Action이 다른 `BasePanel`로 가야 하면 이것도 화면 요청으로 받아 Controller가 `AppNavigator`를 부른다.
- Controller가 Action을 시작하는 것은 공용 코어 문서 11절이 정한 경우(화면이 열리거나 닫힐 때, 기다림이 끼는 일, 이 Panel이 연 `LayeredPanel`이 `Bindings`로 요청한 일, Manager가 보낸 이벤트를 받은 일)와, Controller가 값을 바꾼 뒤 이어서 부르는 화면에 보일 값의 Action뿐이다. effect, 타이머, 이벤트를 받는 함수, `LayeredPanel`에 넘기는 `Bindings`의 함수에서 부른다.
- 값을 바꾼 것이 뒤따르는 일을 일으키면, 값을 바꾼 곳이 이어서 그 일의 Action을 부른다 (화면에 보일 값을 다시 정하는 Action도). Controller가 값을 지켜보다가 시작하는 것은 기다림이 끼는 일뿐이다. 잠깐 보인 뒤 닫는 표시의 타이머처럼 Manager가 필요 없는 화면의 일은 Controller가 UIStateEdit로 직접 기록하고, 그 값으로 정해지는 칸이 있으면 이어서 그 칸을 정하는 Action을 부른다.
- Section 단위 하위 Controller는 두지 않는다. 일의 흐름은 Action에, 그 Panel의 계산과 도우미는 보조 파일에 둔다.
- `tsx`는 `controller/` 아래에서 허용하지 않는다.
- `Controller`가 직접 JSX를 반환하지 않는다.
- `BasePanel` 전환이 필요하면 `Controller`가 `AppNavigator`를 호출한다.
- 현재 Panel 정리나 close animation completion이 필요하면 완료 후 `AppNavigator`를 호출한다.
- `LayeredPanel`의 Controller는 `LayeredPanel` 내부에 같은 패턴으로 둔다. 다만 entrypoint 전환 책임은 갖지 않는다.

## 14) 파일 단위 책임 규칙
### 14-1) `src/entrypoints/<ui_entry>/index.html`
- 역할: HTML UI entrypoint 셸, manifest용 meta 정의, root mount 지점 제공
- 허용: meta 태그, root DOM, script 연결, 최소한의 HTML 셸
- 금지: Panel 비즈니스 로직, 데이터 가공, 복잡한 UI 조립

### 14-2) `src/entrypoints/<ui_entry>/main.tsx`
- 역할: UI surface bootstrap, React root mount, `AppShell`과 `BasePanel` 연결
- 허용: `AppShell` import/렌더링, 첫 `BasePanel`을 `AppShell` 안에 넣기, provider 트리 조립, global styles 연결
- 금지: `Action` 직접 호출, Panel 비즈니스 로직 소유, 복잡한 조건 분기 소유

### 14-3) `src/entrypoints/background.ts`, `src/entrypoints/content.ts`
- 역할: WXT extension entrypoint 정의, manifest 옵션 연결, `main` 시작점 연결
- 허용: `defineBackground`, `defineContentScript` 같은 entrypoint 정의, `main`에서 `Manager`와 `core` 호출
- 시작 코드의 `background.ts`는 `main`에서 `RegisterProcessBridge()`를 부른다. 이 호출은 지우지 않는다.
- 금지: `main` 바깥 실행 코드 누적, 제품 로직 직접 소유, 장문의 유스케이스 구현
- `content.ts`가 UI mount를 만들더라도 화면 조립은 `src/panels/`와 `src/app/`에 위임한다.
- content script가 화면을 띄울 때 mount 코드를 두는 파일과 그 파일이 가져올 수 있는 것은 이 문서가 아직 정하지 않았다. 필요해지면 만들기 전에 사용자에게 묻는다. 화면 자체는 `src/panels/` 아래 `BasePanel`로 만든다.

### 14-4) `src/app/navigation/AppNavigator.ts`
- 역할: 현재 UI surface 안의 `BasePanel` 전환 처리
- 허용: navigation 보조 코드, surface 내부 화면 교체, route-like state orchestration
- 금지: `LayeredPanel` open/close, Section 비즈니스 로직
- 현재 `BasePanel`의 close animation이나 정리가 필요하면 completion 이후 호출된다.

### 14-5) `src/app/shell/AppShell.tsx`
- 역할: 현재 UI surface 전역 shell, provider 연결, `BasePanel`이 들어오는 루트 시각 셸
- 허용: shell layout, provider 연결, global styles 연결
- 금지: Panel 도메인 로직, layered stack 상태 소유, Panel import

### 14-6) `src/app/panel_layer/PanelLayerHost.tsx`
- 역할: 현재 `BasePanel`이 연 `LayeredPanel` stack를 실제로 렌더링
- 허용: layered stack 렌더링, backdrop, enter/exit 애니메이션 연결, completion 통지, focus/dismiss 연결, anchor 위치 보정
- 금지: surface 전환 결정, Panel 도메인 의미 해석
- `PanelLayerHost`는 공용 host일 뿐이며, layered stack의 원본 상태를 소유하지 않는다.

### 14-7) `src/panels/base/<BasePanelName>/<BasePanelName>.tsx`
- 역할: `BasePanel` 최종 화면 셸, Section 조립, layered host 장착 위치
- 허용: Section import, presentation layout 조립, root `data-ue-page`, UIStateEdit와 묶인 Action 부르기와 Section에 건네기(Provider), `LayeredPanel`에 `Bindings` 넘기기, 자기 CSS 파일(`<BasePanelName>.css`) import
- 금지: Action 클래스 직접 호출, `Manager` 직접 호출, browser API 직접 호출, `core` import

### 14-8) `src/panels/layered/<LayeredPanelName>/<LayeredPanelName>.tsx`
- 역할: `LayeredPanel` 최종 화면 셸, Section 조립, layered 전용 표시 구조
- 허용: Section import, layered layout 조립, open/close phase 반영, UIStateEdit와 묶인 Action 부르기와 Section에 건네기(Provider), 자기 CSS 파일(`<LayeredPanelName>.css`) import
- 금지: surface 전환, `AppNavigator` 직접 호출, 특정 `BasePanel` 직접 참조, Action 클래스 직접 호출, `Manager` 직접 호출, `core` import

### 14-9) `src/panels/base/<BasePanelName>/controller/<BasePanelName>Types.ts`
- 역할: Panel이 쓰는 데이터 자료형 (표시용 구조체, enum, 상태의 칸에 담기는 자료형, 화면 요청, 그 화면의 실패 까닭)
- 허용: 타입 선언, enum(enum 대신 쓰는 상수 객체 포함)
- 금지: 함수, Panel 상태의 모양과 처음 값(State 파일에 둔다), 자기 Panel의 State 파일과 UIState 파일 import, 그 밖의 상수(`Controller` 쪽에 둔다), JSX, DOM 접근, 외부 호출

### 14-10) `src/panels/base/<BasePanelName>/controller/<BasePanelName>Controller.ts`
- 역할: Panel 상태 보관과 바꾸는 길(`Change`), 상태를 그대로 내려주기, UIStateEdit와 묶인 Action 내놓기, 사용자 행동이 아닌 일의 Action 시작, 화면 요청 채우기, navigation 호출
- 허용: Panel `Types`, `state/`, UIState 파일 참조, 등록표와 `src/panels/Action.ts` 참조, `AppNavigator` 호출, `core/config`와 `core/localization` 읽기
- 금지: Manager 호출, 화면에 보일 값의 계산, JSX, DOM 직접 조작, `core/infra`와 `core/services` 직접 호출
- layered stack entry 생성 시 `Payload`, `OnComplete`, `OnRequestClose`, 필요 시 결과 이벤트 구독 지점을 함께 구성할 수 있다.

### 14-11) `src/panels/base/<BasePanelName>/controller/actions/<area>/<VerbObject>Action.ts`
- 역할: 동사 하나의 처리 흐름. 입력 검사, 계산(화면에 보일 값 포함), Manager 호출과 그 순서, UIStateEdit로 기록하기, 화면 요청
- 필수: `Action`(`src/panels/Action.ts`)을 상속하고 `Run` 하나를 입구로 둔다. 입력은 타입이 있는 객체 하나다.
- 필수: 결과는 `Success(값)` 또는 `Fail(까닭)`으로 돌려준다 (공용 코어 문서 11-1).
- 상태를 먼저 바꿔 둔 뒤의 단계가 던질 수 있으면 `Attempt`로 받아서 그 상태를 닫는 기록을 한다.
- 허용: `Manager` 호출, Panel `Types`, `state/`, UIState 파일(Context의 자료형), 보조 파일의 계산 읽기, `core/config`와 `core/localization` 읽기
- 금지: JSX 반환, Section import, 다른 Action import, 필드에 상태 두기, UIStateEdit 말고 다른 길로 상태 바꾸기, `core/infra`와 `core/services` 직접 호출

### 14-12) `src/panels/base/<BasePanelName>/sections/<SectionName>/<SectionName>.tsx`
- 역할: JSX 렌더링, UI 분해, 사용자 이벤트를 UIStateEdit의 setter나 묶인 Action에 연결
- 허용: JSX, className, `data-ue-*` 메타, Fragment 조립, `Use<BasePanelName>UIStateEdit()`와 `Use<BasePanelName>Actions()`로 두 묶음 얻기, 처리 함수 안에서 setter와 묶인 Action을 차례로 부르기, DOM 다루기용 `useRef`와 그것을 쓰는 `useEffect`, 자기 CSS 파일(`<SectionName>.css`) import
- 금지: Action 클래스 직접 호출, `Manager` 직접 호출, 비즈니스 규칙 직접 구현, 상태 두기(`useState`, `useReducer`), 화면에 보일 값의 계산
- 필수: 사용자 표시 문자열은 `src/core/localization/` 리소스를 통해 참조한다.
  Section 파일은 `core`를 직접 import하지 않는다 (의존 허용 매트릭스). 문자열은 Controller가 읽어서 props로 내려준다.

### 14-13) Section props / 표시 타입
- 기본: Section props 타입은 해당 `<SectionName>.tsx` 안에 둔다.
- 역할: Section의 props는 자기 상태(`<SectionName>State`. 기억할 것이 없는 `LayeredPanel`에서는 받은 `Payload`의 칸)와, Controller 쪽이 문자열 파일에서 읽어 둔 고정 글자다. 사용자 이벤트는 props로 받지 않고 UIStateEdit의 setter나 묶인 Action에 연결한다.
- 표시용 파생 구조체의 타입은 Panel `Types`에 둔다.
- 허용: Section-local props 타입, 그리기만 하는 Section-local render 보조 함수(계산은 하지 않는다).
- 금지: Section별 `ViewModel.ts` 기본 생성, 외부 호출, 저장 규칙 소유, 지금 상태를 보고 기록할지나 어느 칸을 바꿀지 정하는 일(Action이 한다).

### 14-14) `src/managers/<manager_name>/<ManagerName>.ts`
- 역할: 공용 코어 문서의 Manager 유형 가운데 하나에 해당하는 비시각 책임
- 필수: `Manager`를 상속하고 `Type`에 유형을 적는다.
- 금지: JSX, Panel 내부 파일 참조

### 14-15) `src/managers/data/<data_name>/<DataName>DataManager.ts`
- 역할: 표 하나 또는 묶음 데이터 파일 하나를 읽어 조회하게 한다
- 필수: 표는 `DataTableManager`를, 묶음 데이터는 `JsonDataManager`를 상속한다.
- 허용: 데이터 파일 import, 조회에 필요한 가공 결과 보관
- 금지: 자기 데이터 파일을 읽는 것 말고의 외부 호출, 데이터 변경, JSX

### 14-16) `src/define/<Subject>Types.ts`
- 역할: 주인이 하나로 정해지지 않는 데이터 자료형과 고정된 정의
- 허용: 타입 선언, enum(enum 대신 쓰는 상수 객체 포함), 식별자나 키처럼 뜻이 고정된 상수
- 금지: 함수, JSX, 다른 계층 import

### 14-17) `src/panels/base/<BasePanelName>/controller/<BasePanelName><Responsibility>.ts`
- 역할: 메인 Controller에서 책임 이름으로 떼어 낸 보조 파일. 그 Panel의 Action이 쓰는 계산(화면에 보일 값, 늦게 온 결과를 가르는 값 등)과 도우미를 둔다. 계산한 값을 돌려줄 뿐 기록하지 않는다. 일의 흐름(Action에 둔다)은 두지 않는다.
- 허용과 금지는 메인 Controller와 같다. 다만 화면에 보일 값의 계산은 여기에 둔다(계산한 값을 돌려주기만 한다). 상태 보관과 바꾸는 길(`Change`), 두 묶음 만들기, effect는 메인 Controller에 남긴다.

### 14-18) `src/panels/base/<BasePanelName>/controller/<BasePanelName>ActionMap.ts`
- 역할: 그 Panel의 Action 등록표, 묶음의 자료형, Section이 묶음을 얻는 React Context(`<BasePanelName>ActionBundle`)와 `Use<BasePanelName>Actions()`
- 허용: 그 Panel의 Action 클래스 import
- 금지: 등록표에 없는 함수를 Section에 내놓는 것, Manager 호출, JSX

### 14-19) `<BasePanelName>Interface.ts`, `<LayeredPanelName>Interface.ts`
- 역할: Panel이 밖에 내놓는 입력과 결과의 자료형. `BasePanel`은 진입 입력과 props, `LayeredPanel`은 `Payload`, `Result`, `Bindings`다.
- 허용: 타입 선언, enum(enum 대신 쓰는 상수 객체 포함), `LayeredPanel`이면 그 Panel을 가리키는 식별자 상수(layered stack entry의 `PanelId`에 넣는 값)
- 금지: 함수, JSX, 그 Panel 안에서만 쓰는 자료형 (Panel `Types`에 둔다)
- 필수: 그 `LayeredPanel`을 여는 쪽과 그리는 쪽(`BasePanel` root 파일)은 이 식별자 상수를 가져다 쓴다. 두 쪽 모두 그 문자열을 직접 적지 않는다.

### 14-20) `src/managers/helper/<role>/<Role>HelperManager.ts`
- 역할: 앱의 내용과 무관하게 여러 곳이 쓰는 도우미 기능. 역할별로 하나씩 둔다.
- 필수: `Manager`를 상속하고 `Type`에 `ManagerType.Helper`를 적는다.
- 금지: JSX, Panel 내부 파일 참조, 앱의 정책이나 데이터에 기대는 로직

### 14-21) `<ManagerName>Types.ts`, `<DataName>Row.ts`, `<DataName>DataTypes.ts`
- 역할: Manager가 내놓는 데이터 자료형과 Manager가 가진 상태의 타입. `<DataName>Row.ts`는 표의 행 클래스, `<DataName>DataTypes.ts`는 묶음 데이터에서 객체 하나의 타입이다.
- 허용: 타입 선언, enum(enum 대신 쓰는 상수 객체 포함). 행 클래스는 열을 읽는 생성자를 가진다.
- 금지: 함수, 상태 값, 그 밖의 상수(Manager 파일에 둔다), JSX, Panel의 `Types` 참조

### 14-22) `src/panels/Action.ts`, `src/panels/ActionTypes.ts`
- 역할: 모든 Panel의 Action이 함께 쓰는 것. 상위 클래스(`Action`), 결과(`Success`, `Fail`, `Attempt`), 묶는 도구(`BindActions`)와 그 자료형(`ActionResult`, `ActionProblem`, `ActionContext`, `BoundActions`)
- 시작 코드가 넣어 둔 대로 둔다. 들어 있는 코드는 달리 방법이 없을 때만 고친다.
- 금지: 특정 Panel의 내용, JSX

### 14-23) `src/panels/base/<BasePanelName>/controller/state/<SectionName>State.ts`, `<BasePanelName>State.ts`
- 역할: Panel 상태의 정의 (공용 코어 문서 11-2). Section 하나의 상태, 또는 Section 상태들과 Panel 자체의 칸을 모은 Panel의 상태
- 허용: 상태 인터페이스, 처음 값 상수(`Initial<SectionName>State`, `Initial<BasePanelName>State`), 다른 State 파일, Panel `Types`, Manager의 Types 파일, `PanelLayerTypes`, `define`의 자료형 import
- 금지: 함수, JSX, 외부 호출, 자기 Panel의 Controller, UIState 파일, 등록표, Action import

### 14-24) `src/panels/base/<BasePanelName>/controller/<BasePanelName>UIState.ts`
- 역할: 상태를 기록하는 setter 묶음(UIStateEdit)과, Section이 그 묶음을 얻는 React Context(`<BasePanelName>UIStateEditBundle`)와 `Use<BasePanelName>UIStateEdit()`, Action이 받는 Context의 자료형(`<BasePanelName>ActionContext`), setter가 받는 입력의 자료형
- 허용: `state/`와 Panel `Types` 참조, Manager의 Types 파일과 `PanelLayerTypes`의 자료형, `src/panels/ActionTypes.ts` 참조
- 금지: Manager 호출, Action import, setter 안의 조건(판단), 기록할 값 만들기, 화면에 보일 값의 계산이나 글 만들기, JSX, `core/infra`와 `core/services` 직접 호출

## 15) TS / TSX 규칙
- `tsx` 파일은 아래 위치에서만 허용한다.
- `src/entrypoints/<ui_entry>/main.tsx`
- `src/app/shell/**/*.tsx`
- `src/app/panel_layer/**/*.tsx`
- `src/design/GlobalDesign.global.tsx`
- `src/panels/base/**/*.tsx`
- `src/panels/layered/**/*.tsx`
- 다만 Panel의 `controller/` 아래에는 `tsx`를 두지 않는다.
- 그 외의 `background.ts`, `content.ts`, `Controller`, `UIState`, `State`, `Action`, `Types`, `Manager`, `core`, `define`, `navigation` 파일은 `ts`를 사용한다.

## 16) Import / 타입 / 품질 규칙
- `any` 타입 사용을 금지한다.
- 타입이 불명확하면 `unknown`과 타입 가드 또는 명시적 인터페이스로 정리한다.
- 선언만 있고 사용하지 않는 변수, import, 함수는 작업 종료 전 제거한다.
- 다만 시작 코드가 넣어 둔 파일과 폴더는 쓰는 곳이 없어도 지우지 않는다. 프로젝트를 만든 직후에 `src/` 아래에 들어 있던 것이 시작 코드다. 그때의 목록을 알 수 없으면 6절 구조도에 자리표시(`<…>`) 없이 적힌 파일과 폴더를 시작 코드로 본다. 저장소에 생성 도구가 남긴 첫 커밋(`Initialize project scaffold`)이 있으면 거기에 든 `src/` 아래의 것도 시작 코드다.
- import/export는 항상 완결되어야 한다.
- 순환 참조를 금지한다.
- Section 표시용 배열, 탭 구성, 카드 목록, 메뉴 목록 같은 데이터는 JSX 안에 직접 박아 두지 않는다.

## 17) 의존 허용 매트릭스
- 허용 줄에 홀로 적은 `BasePanel`, `LayeredPanel`은 그 Panel의 root 파일을 뜻한다. 금지 줄에서는 그 Panel의 모든 파일을 뜻한다. `controller`는 Panel의 `controller/` 폴더에서 `Types` 파일과 `actions/`를 뺀 파일(메인 Controller와 보조 파일, UIState 파일, 등록표, `state/`의 State 파일 등)을 뜻한다. `app`은 `src/app/`의 `navigation/`, `shell/`, `panel_layer/`를 뜻한다.
- 허용: `src/entrypoints/<ui_entry>/main.tsx -> AppShell`
- 허용: `src/entrypoints/<ui_entry>/main.tsx -> BasePanel`
- 허용: `main.tsx, app -> design`
- 허용: `main.tsx, app -> core/config|core/localization`
- 허용: `BasePanel -> BasePanel controller|types`
- 허용: `BasePanel -> BasePanel sections`
- 허용: `BasePanel -> PanelLayerHost`
- 허용: `BasePanel -> LayeredPanel`
- 허용: `BasePanel, BasePanel controller, BasePanel actions, BasePanel types -> LayeredPanel Interface`
- 허용: `BasePanel controller -> actions`
- 허용: `BasePanel controller -> core/config|core/localization`
- 허용: `BasePanel controller -> AppNavigator`
- 허용: `BasePanel controller -> layered stack state`
- 허용: `LayeredPanel -> LayeredPanel controller|types`
- 허용: `LayeredPanel -> LayeredPanel sections`
- 허용: `LayeredPanel controller -> actions`
- 허용: `LayeredPanel controller -> core/config|core/localization`
- 허용: `panels, PanelLayerHost -> PanelLayerTypes`
- 허용: `Panel의 root, controller, actions, types -> 자기 Panel의 types|Interface`
- 허용: `Panel의 controller, actions -> src/panels/Action.ts|ActionTypes.ts`
- 허용: `Panel의 types -> src/panels/ActionTypes.ts`
- 허용: `actions -> 자기 Panel의 controller 보조 파일` (그 Panel만 쓰는 계산을 읽을 때)
- 허용: `actions -> 자기 Panel의 state|UIState 파일` (상태와 Context의 자료형)
- 허용: `actions -> managers`
- 허용: `actions -> core/config|core/localization`
- 허용: `managers -> managers`
- 허용: `managers -> core`
- 허용: `section -> 자기 Panel의 types|Interface`
- 허용: `section -> 자기 Panel의 등록표` (`Use<BasePanelName>Actions()`)
- 허용: `section -> 자기 Panel의 UIState 파일` (`Use<BasePanelName>UIStateEdit()`)
- 허용: `section -> 자기 Panel의 state` (자기 상태의 자료형)
- 허용: `모든 계층 -> define`
- 허용: `panels -> design`
- 허용: `background.ts -> core|managers`
- 허용: `content.ts -> core|managers`
- 금지: `main.tsx -> controller|actions|managers`
- 금지: `background.ts, content.ts -> controller|actions`
- 금지: `AppShell -> panels`
- 금지: `AppNavigator -> panels|controller`
- 금지: `PanelLayerHost -> controller`
- 금지: `Panel root 파일 -> actions|managers|core`
- 금지: `section -> actions|managers|core`
- 금지: `actions -> 자기 Panel의 다른 actions`
- 금지: `Panel의 types -> 자기 Panel의 state|UIState 파일`
- 금지: `controller -> managers` (Manager의 Types 파일에서 자료형만 가져오는 것과, Controller가 Manager의 이벤트를 듣는 `SubscribeRemoteEvent`는 뺀다)
- 금지: `controller, actions -> core` (위에서 허용한 `core/config|core/localization`은 뺀다)
- 금지: `controller -> section`
- 금지: `LayeredPanel -> AppNavigator`
- 금지: `LayeredPanel -> 특정 BasePanel 직접 참조`
- 금지: `panel A의 파일 -> panel B의 내부 파일` (panel B의 root 파일과 `Interface` 파일은 내부 파일이 아니다. 그 둘을 가져올 수 있는 쪽은 위의 허용 줄이 정한다)
- 금지: `core -> panels`
- 금지: `core -> managers`
- 금지: `managers -> panels`
- 금지: `define -> 다른 계층`
- 이 목록은 헷갈리기 쉬운 방향을 모은 것이다. 목록에 없는 방향은 본문의 허용과 금지로 판단한다.

## 18) WXT entrypoint / 설정 규칙
- 프로젝트 루트의 `wxt.config.ts`는 WXT build 설정만 담당한다.
- `src/app.config.ts`는 runtime config 정의만 담당한다.
- 루트의 `.env`, `.env.publish`는 환경값 소스이며, feature 코드에서는 `src/core/config/`를 경유해 접근한다. 이 둘과 `web-ext.config.ts`는 `.gitignore`에 들어 있어 커밋되지 않는다.
- `wxt.config.ts`, `app.config.ts`, `web-ext.config.ts`에 제품 로직을 넣지 않는다.
- HTML UI entrypoint의 manifest 관련 옵션은 `index.html` meta 태그로 관리한다.
- `background.ts`, `content.ts`의 manifest 관련 옵션은 entrypoint 정의 코드 안에서 관리한다.
- WXT entrypoint는 route 트리가 아니라 번들 입력 목록이다. 웹앱 route 구조처럼 설계하지 않는다.
- `background.ts`, `content.ts`는 WXT build 중 Node 환경에서 import될 수 있으므로 실행 코드를 `main` 바깥에 두지 않는다.

## 19) LayeredPanel 분리 기준
- 아래 항목 중 2개 이상이면 기본적으로 `LayeredPanel`로 분리한다.
- backdrop, focus trap, dismiss 정책이 필요하다.
- open/close completion이 중요하다.
- modal, drawer, popup, side sheet처럼 별도 레이어 의미가 분명하다.
- 부모 화면과 분리된 payload 또는 독립 상태를 가진다.
- 여러 `BasePanel`에서 재사용 가능성이 있다.
- 내부 구조가 여러 Section으로 나뉜다.

- 아래는 위 기준에 2개 이상 해당하지 않는 동안 `BasePanel` 또는 Section 내부 조각으로 유지할 수 있다.
- tooltip
- dropdown
- hover card
- toast
- 간단한 context menu
- inline expand

## 20) 테스트와 검증
- `BasePanel controller`: UIStateEdit의 setter가 상태를 바꾸는 테스트 권장
- `LayeredPanel`: open/close phase와 dismiss 흐름 테스트 권장
- `actions`: 행동의 흐름, Manager를 부르는 순서, Success와 Fail 테스트 권장
- `section`: 핵심 렌더링 스모크 테스트 권장
- `manager`: 공용 로직 단위 테스트 권장
- 완료 기준:
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- `npm run dev`로 확장을 띄워 고친 화면이 나오는지 본다. 끝나지 않는 명령이므로 확인한 뒤 끈다. 화면을 볼 수 없는 환경이면 띄워 보지 못했다고 보고한다.
- `npm run lint`, `npx tsc --noEmit`, `npm run build`는 오류와 경고 없이 끝나야 한다. `npm run dev`는 확장이 뜨고 터미널에 오류가 없어야 한다.

## 21) 생성 시 금지 패턴
- `<BasePanelName>.tsx` 없이 `main.tsx`가 직접 화면을 조립하는 구조
- `Section`마다 별도 Controller를 두는 구조
- Controller가 Manager를 부르거나, Manager 함수 하나마다 Action을 하나씩 만드는 구조
- 들어온 값을 그대로 기록하는 일을 Action으로 만드는 구조
- View나 Controller, setter가 화면에 보일 값을 계산하는 구조
- Section이 `useState`나 `useReducer`로 상태를 갖는 구조
- `Section` 내부에서 browser API, storage, 외부 SDK를 직접 호출하는 구조
- `LayeredPanel`을 surface나 entrypoint처럼 직접 대표시키는 구조
- `tsx`를 Controller, Action, Manager에 섞는 구조
- `LayeredPanel`이 특정 `BasePanel`을 직접 import해 강결합되는 구조
- `background.ts`, `content.ts`에 제품 로직을 직접 누적하는 구조
- 확장의 페이지와 background 사이에 process bridge 말고 다른 메시지 길을 만드는 구조
- `content.ts`가 사용자 화면을 직접 흩뿌리고 `BasePanel` 경계를 만들지 않는 구조
