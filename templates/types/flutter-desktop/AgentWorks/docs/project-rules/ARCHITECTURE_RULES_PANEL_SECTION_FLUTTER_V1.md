# ARCHITECTURE RULES (Panel-Section, Flutter Profile) V1

## 1) 문서 역할
- 이 문서는 Flutter/Dart 프로젝트에서 `Panel-Section-Controller` 공용 규칙을 실제 경로와 파일 책임으로 매핑하는 플랫폼 전용 아키텍처 문서다.
- 공통 개념과 책임 정의는 반드시 `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`를 따른다.
- 이 문서는 공용 `Panel` 개념을 Flutter 기준의 `BasePanel`, `LayeredPanel`, `Section`, `Fragment`, `Controller`, `Action`, `Manager`로 매핑한다.
- 이 문서는 구조, 경로, 라우팅 진입, BasePanel 전환, LayeredPanel 배치를 Flutter 기준으로 고정한다.

## 2) 적용 범위
- 전제 프로젝트는 Flutter + Dart다.
- 기본 진입점은 `lib/main.dart`다.
- 라우팅은 `go_router` 또는 Navigator 2.0 계열을 전제로 한다.
- 전역 디자인 SSOT는 `lib/design/global_design.dart`다.
- 이 문서는 Flutter 모바일, 데스크톱, 내부 툴형 앱에 공통 적용할 수 있다.

## 3) 우선순위
- 1순위: `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
- 2순위: 본 문서와 `ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md`. 둘이 다르면 본 문서가 맞다.
- 3순위: 같은 폴더의 `FLUTTER_PLATFORM_PROFILE_*` 문서를 비롯한 그 밖의 프로젝트 문서
- 4순위: 개별 작업 요구사항
- 본 문서는 공용 문서의 개념을 실제 경로로 매핑하는 문서이며, 공용 문서의 개념을 변경할 수 없다.
- 공용 코어 문서가 플랫폼 문서라고 부르는 것이 본 문서다.
- `REVIEW_SCORING_GUIDE_PANEL_SECTION_FLUTTER_V1.md`는 리뷰할 때 쓰는 채점 기준이다. 규칙을 더하지 않으며, 위의 1 ~ 3순위 문서와 다르면 그 문서가 맞다.

## 4) 공통 코딩 컨벤션
- 중괄호는 `Allman brace style`을 사용한다.
- 식별자 이름은 기본적으로 `PascalCase`를 사용한다.
- 언어와 Flutter가 이름을 정해 둔 것은 그 이름을 그대로 쓴다. `main`, `build`, `createState`, `toString`, `hashCode`처럼 재정의하거나 프레임워크가 부르는 멤버가 그렇다. 재정의하는 메서드의 매개변수도 원래 이름을 그대로 쓴다 (`build(BuildContext context)`, `operator ==(Object other)`). Dart에서 굳어진 `copyWith`도 그대로 쓴다. import의 `as` 이름은 소문자와 밑줄로 쓴다. 직접 짓는 이름은 콜백의 매개변수까지 `PascalCase`다.
- 지역 변수, 매개변수, 필드의 이름이 `Text`, `Row`, `Column`처럼 그 파일에서 쓰는 타입의 이름과 같아지면 다른 이름을 고른다.
- Dart 코드의 들여쓰기는 공백 2칸, 문자열은 작은따옴표를 쓴다. YAML, JSON과 프레임워크가 만든 파일은 그 파일의 모양을 그대로 따른다.
- boolean 조건은 축약형 부정보다 명시형 비교를 우선한다.
- 예: `if(IsReady == false)`
- Dart 파일명과 디렉터리명은 `snake_case`를 사용한다.
- `lib/` 하위 import는 `package:<app_name>/...` 절대 경로를 기본으로 사용한다.
- 상위 상대 경로 import(`../`, `../../`)는 금지한다.
- 동일 폴더 로컬 파일만 상대 경로를 허용한다.

## 5) 핵심 원칙
- 사용자 화면의 제품 구조는 `lib/panels/` 아래에 둔다.
- `BasePanel`과 `LayeredPanel`은 공용 `Panel` 개념을 Flutter에서 역할별로 나눈 플랫폼 프로파일 용어다.
- app route는 `BasePanel` 선택과 교체만 담당한다.
- `LayeredPanel`은 route 대상이 아니다.
- 현재 화면에서 어떤 `LayeredPanel`을 띄우고 닫을지는 현재 활성 `BasePanel`이 자기 로컬 layered stack으로 직접 관리한다.
- `LayeredPanel`은 여러 `BasePanel`에서 재사용할 수 있다.
- `Section`, `Tab`, Panel 내부 표시 상태 전환은 기본적으로 route가 아니라 현재 `BasePanel Controller` 상태로 처리한다.
- Panel 내부 시각 분해 단위는 `Section`이며, Widget 트리는 Panel root, Section, Fragment, AppShell, PanelLayerHost에서만 작성한다.
- `Controller`, `UIState`, `State`, `Action`, `Types`는 Widget 선언이 없는 Dart 파일로 분리하고, Widget `build(...)`는 시각 조립 파일에만 둔다.
- Controller는 Manager를 부르지 않는다. Action은 외부 API, DB, 파일시스템, 네트워크를 직접 호출하지 않고 `Manager`를 거친다. 어떤 Manager를 어떤 순서로 부를지는 Action이 정한다. 호출의 구현은 `lib/core/infra/`에 둔다.
- 비시각 책임은 공용 코어 문서의 Manager 규칙에 해당할 때만 `lib/managers/`에 둔다.
- `LayeredPanel`의 open/close lifecycle, focus/dismiss 정책 상세는 `ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md`를 따른다.

## 6) 표준 디렉터리 구조
```text
assets/
└─ text_data/
   ├─ table/                        # 표 데이터 (CSV)
   └─ json_data/                    # 키 하나에 값의 묶음이 붙는 데이터 (JSON)

lib/
├─ main.dart
├─ app/
│  ├─ command/                      # 밖에서 온 명령의 길을 잇는다 (8-8)
│  │  ├─ command_mode.dart          # 명령으로 실행됐을 때의 처리
│  │  └─ register_command_channel.dart   # 떠 있는 앱이 명령을 받게 한다
│  ├─ navigation/
│  │  └─ app_navigator.dart
│  ├─ panel_layer/
│  │  ├─ panel_layer_host.dart
│  │  └─ panel_layer_types.dart     # layered stack의 자료형
│  ├─ router/
│  │  └─ app_router.dart
│  └─ shell/
│     └─ app_shell.dart
├─ core/
│  ├─ config/
│  │  └─ command_profile.dart       # 명령 통로의 설정 (8-8)
│  ├─ infra/
│  │  ├─ command_channel.dart       # 밖에서 온 명령이 떠 있는 앱에 닿는 통로
│  │  └─ screen_operator.dart       # 떠 있는 화면을 읽고 조작하는 함수
│  ├─ localization/
│  │  └─ strings.dart               # 사용자에게 보이는 문자열
│  └─ services/
│     └─ csv_parser.dart            # 표의 CSV를 읽는 파서
├─ define/                          # 주인이 하나로 정해지지 않는 자료형
│  └─ <subject>_types.dart          # 주제별로 나눈다
├─ design/
│  └─ global_design.dart
├─ managers/
│  ├─ manager.dart                  # 모든 Manager의 뿌리 클래스
│  ├─ manager_types.dart            # Manager 유형
│  ├─ manager_events.dart           # Manager가 화면에 알리는 이벤트의 길 (8-8)
│  ├─ data/                         # 데이터 Manager
│  │  ├─ data_table_manager.dart
│  │  ├─ data_table_record.dart
│  │  ├─ data_table_row.dart
│  │  ├─ data_table.dart
│  │  ├─ json_data_manager.dart
│  │  └─ <data_name>/
│  │     ├─ <data_name>_data_manager.dart
│  │     ├─ <data_name>_row.dart        # 표일 때
│  │     └─ <data_name>_data_types.dart # 묶음 데이터일 때
│  ├─ helper/                       # 헬퍼형 Manager (필요해지면 만든다)
│  │  └─ <role>/
│  │     └─ <role>_helper_manager.dart
│  ├─ command/                      # 밖에서 온 명령을 받는 Manager (8-8)
│  │  ├─ command_manager.dart       # 뿌리 클래스
│  │  ├─ command_manager_types.dart # 명령의 정의와 오류의 자료형
│  │  ├─ command_manager_map.dart   # 등록 목록
│  │  ├─ command_call.dart          # 받은 요청을 등록된 명령에 넘기는 함수
│  │  ├─ command_arguments.dart     # 실행 인자를 요청으로 읽는 함수
│  │  ├─ screen_command_manager/
│  │  │  └─ screen_command_manager.dart   # 화면을 조작하는 명령
│  │  └─ <name>_command_manager/
│  │     ├─ <name>_command_manager.dart
│  │     └─ <name>_command_manager_types.dart
│  └─ <manager_name>/
│     ├─ <manager_name>.dart
│     └─ <manager_name>_types.dart
└─ panels/
   ├─ action.dart                   # Action의 결과, 실패의 까닭, 상위 클래스, Context (13절)
   ├─ base/
   │  └─ <base_panel_name>/
   │     ├─ <base_panel_name>_panel.dart
   │     ├─ <base_panel_name>_interface.dart
   │     ├─ controller/
   │     │  ├─ <base_panel_name>_controller.dart
   │     │  ├─ <base_panel_name>_ui_state.dart   # 상태를 기록하는 setter 묶음 UIStateEdit (13절)
   │     │  ├─ <base_panel_name>_types.dart
   │     │  ├─ <base_panel_name>_action_map.dart   # Action 묶음 클래스. 그 Panel의 등록표 (13절)
   │     │  ├─ <base_panel_name>_<responsibility>.dart   # 필요할 때만 두는 보조 파일
   │     │  ├─ <base_panel_name>_subscription_controller.dart   # Manager의 이벤트를 듣는 Panel만 두는 구독 Controller (13절)
   │     │  ├─ state/
   │     │  │  ├─ <base_panel_name>_state.dart        # Panel의 상태: Section 상태의 조립과 Panel 자체의 칸 (13절)
   │     │  │  └─ <section_name>_section_state.dart   # 기억할 것이 있는 Section마다 하나
   │     │  └─ actions/
   │     │     └─ <area>/                        # 그 화면의 기능 영역 (소문자와 밑줄)
   │     │        └─ <verb_object_action>.dart   # 동사 하나에 하나 (create_project_action.dart)
   │     └─ sections/
   │        ├─ <section_name>/
   │        │  ├─ <section_name>_section.dart
   │        │  └─ fragments/
   │        │     └─ <fragment_name>_fragment.dart
   │        └─ <tab_group_name>/
   │           ├─ tab_selector/
   │           │  └─ tab_selector_section.dart
   │           ├─ tab_viewport/
   │           │  └─ tab_viewport_section.dart
   │           └─ tab_fragments/
   │              ├─ <tab_a_section>.dart
   │              └─ <tab_b_section>.dart
   └─ layered/
      └─ <layered_panel_name>/
         ├─ <layered_panel_name>_panel.dart
         ├─ <layered_panel_name>_interface.dart
         ├─ controller/
         │  ├─ <layered_panel_name>_controller.dart
         │  ├─ <layered_panel_name>_ui_state.dart
         │  ├─ <layered_panel_name>_types.dart
         │  ├─ <layered_panel_name>_action_map.dart
         │  ├─ state/
         │  │  ├─ <layered_panel_name>_state.dart
         │  │  └─ <section_name>_section_state.dart
         │  └─ actions/
         │     └─ <area>/
         │        └─ <verb_object_action>.dart
         └─ sections/
            └─ <section_name>/
               ├─ <section_name>_section.dart
               └─ fragments/
                  └─ <fragment_name>_fragment.dart
```

## 7) App-Level 구조
- app-level route 계층은 아래 세 책임만 가진다.
- route 전환
- `BasePanel` 교체
- 전역 shell 유지

- `LayeredPanel` open/close는 app-level route가 아니라 현재 `BasePanel` 내부 책임이다.
- `AppShell`은 route가 바뀌어도 유지되는 전역 셸이다.
- `AppNavigator`는 `BasePanel` 전환 진입점이다.
- `PanelLayerHost`는 현재 `BasePanel`이 소유한 layered stack를 그리는 host이며, app-level 라우터가 아니다.
- 기본 흐름은 아래와 같다.

```text
Section Event
-> UIStateEdit의 setter 또는 Action (BasePanel Controller가 내놓은 것)
-> BasePanel Controller (기록된 상태를 보관하고, Action의 화면 요청을 받는다)
-> if same BasePanel:
   state change or layered panel update
-> if BasePanel change required:
   current BasePanel cleanup / close completion
   -> AppNavigator
   -> route change
   -> next BasePanel mount
```

### 7-1) `lib/main.dart`, `lib/app/router/`
- 역할: Flutter 앱 시작점, router 연결, app shell 수준의 최소 wiring.
- 허용: app bootstrap, router 정의, `BasePanel` 연결, 전역 theme 적용.
- 금지: `Controller`, `Action`, `Manager` 직접 구현, Panel 비즈니스 로직 소유, 복잡한 Widget 조립.
- 필수: route builder는 가능한 한 해당 `BasePanel` root 파일만 연결하는 얇은 라우트 셸이어야 한다.
- `main.dart`는 `AppShell`을 올리고 `lib/app/router/`의 router를 잇는다. route마다 어느 `BasePanel`을 띄울지는 router가 정한다. `AppShell`은 Panel과 router를 가져오지 않고 받은 것을 그린다.
- `main.dart`는 화면을 올리기 전에 명령으로 실행됐는지부터 본다. 명령으로 실행됐으면(`<앱> call …`, 8-8) 화면을 올리지 않고 그 명령만 처리한다(`StartCommandMode`). 아니면 명령의 길을 잇고(`RegisterCommandChannel`) 화면을 올린다. 이 갈림은 시작 코드가 넣어 둔 대로 둔다. `main.dart`의 다른 곳을 고칠 때도 지우거나 순서를 바꾸지 않는다.
- `lib/app/command/`는 밖에서 온 명령의 길을 잇는 자리다. 시작 코드가 넣어 둔 것은 `command_mode.dart`와 `register_command_channel.dart`다. 이 두 파일은 그대로 두고 이 폴더에 파일을 더하지 않는다. 밖에서 명령으로 부를 일이 새로 생기면 `lib/managers/command/`에 Manager를 더한다 (8-8). 들어 있는 코드는 달리 방법이 없을 때만 고치고, 기능을 더하려고 고치지 않는다. 고쳤으면 이유를 보고한다.
- 시작 코드의 `AppShell`은 `Child`로 받은 화면을 그리고, 받은 것이 없으면 자리 표시를 그린다. router를 채울 때 `AppShell`이 받는 것도 함께 맞춘다.
- 시작 코드의 `app_router.dart`, `AppNavigator`, `PanelLayerHost`는 빈 틀이다. 처음 쓰게 될 때 채운다. router 패키지는 들어 있지 않으므로 쓰기로 하면 그때 더한다.

### 7-2) `lib/app/navigation/`
- 경로: `lib/app/navigation/`
- 역할: app-level `BasePanel` 전환을 담당하는 navigation 계층이다.
- 기준 파일: `app_navigator.dart`
- 허용: route 이동 보조 코드, `BasePanel` 교체, app-level navigation intent 처리
- 금지: `LayeredPanel` open/close, Section 비즈니스 로직 소유
- 기본 구조에서는 `app_navigator.dart` 1개 파일로 시작한다.
- `BasePanel` 전환은 `BasePanel Controller -> AppNavigator -> route change` 흐름을 따른다.

### 7-3) `lib/app/shell/`
- 경로: `lib/app/shell/`
- 역할: 앱 전역 shell과 root viewport 성격의 시각 껍데기를 둔다.
- 기준 파일: `app_shell.dart`
- 허용: provider 연결, 전역 스타일 연결, 현재 `BasePanel`이 들어오는 루트 셸 구성
- 시작 코드의 `AppShell`은 `Child`로 받은 것이 없을 때 자리 표시를 그린다.
- 금지: Panel 비즈니스 로직, `LayeredPanel` 상태 소유, Panel import

### 7-4) `lib/app/panel_layer/`
- 경로: `lib/app/panel_layer/`
- 역할: 현재 `BasePanel`이 연 `LayeredPanel` stack을 실제로 렌더링하는 공용 host 계층이다.
- 기준 파일: `panel_layer_host.dart`, `panel_layer_types.dart`
- 허용: layered stack 렌더링, backdrop, enter/exit 애니메이션 연결, completion 통지, focus/dismiss 연결, anchor 위치 보정
- `panel_layer_types.dart`는 layered stack의 자료형(`LayeredPanelPhase`, `LayeredCloseReason`, `LayeredPanelEntry`)을 선언한다. Panel마다 다시 선언하지 않고 여기서 가져다 쓴다.
- 금지: app-level route 판단, Panel 도메인 의미 소유
- 상세 계약은 `ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md`를 따른다.

## 8) Core / Design / Managers / Define 경계
### 8-1) `/core`
- 경로: `lib/core/`
- 역할: 전역 공통 설정, 외부 연동 구현, 시작 코드가 넣어 둔 공통 코드를 담는다.
- 주요 하위 단위:
- `config/`: 환경값, 런타임 프로파일, feature flag, 정책성 상수. 시작 코드가 넣어 둔 것은 명령 통로의 설정(`command_profile.dart`, 8-8)이다. 그 밖의 파일은 필요해지면 만든다.
- `infra/`: API client, storage adapter, auth adapter, 외부 SDK 연동. 밖에서 온 명령이 떠 있는 앱에 닿는 통로(`command_channel.dart`)와 떠 있는 화면을 읽고 조작하는 함수(`screen_operator.dart`)는 시작 코드가 넣어 둔 것이다 (8-8).
- `localization/`: 사용자에게 보이는 문자열과 locale 규칙. 문자열은 `strings.dart`의 `Strings` 클래스에 상수로 적고, 필요한 항목을 이 파일에 더한다.
- `services/`: 시작 코드가 공통 코드를 넣는 자리. 현 버전에서 들어 있는 것은 표의 CSV를 읽는 `csv_parser.dart`다 (쓰는 법은 8-4). 앱을 만들면서 여기에 더하지 않는다. 들어 있는 코드는 달리 방법이 없을 때만 고치고, 기능을 더하려고 고치지 않는다. 고쳤으면 이유를 보고한다.
- 금지: 특정 Panel 전용 상태, 특정 Panel 전용 시각 로직, 특정 Section 전용 정책
- 허용: `managers -> core`. Panel 쪽에서는 Controller와 Action이 `core/config`와 `core/localization`을 가져올 수 있다. `core`의 그 밖의 것은 Action이 Manager를 거쳐 쓴다. Panel root 파일, Section, Fragment는 `core`를 가져오지 않는다.
- 금지: `core -> panels`
- 금지: `core -> managers`
- 로컬 개발 런타임과 실제 배포 런타임의 차이를 다루는 코드가 필요해지면 `lib/core/config/`에 파일을 만들어 한곳에서 관리한다.
- 금지: `main.dart`, `app_shell.dart`, Panel root 파일, `Section`, `Controller`에 환경 분기를 흩뿌리는 패턴

### 8-2) `/design`
- 경로: `lib/design/`
- 역할: 전역 디자인 SSOT를 담는 레이어다.
- 기준 파일: `lib/design/global_design.dart`
- 허용: 디자인 토큰, ThemeData, ThemeExtension, 전역 스타일 기준
- 금지: Panel 전용 Widget 조립, Section 전용 상태, 비즈니스 로직

### 8-3) `/managers`
- 경로: `lib/managers/`
- 역할: Panel과 무관하게 성립하는 비시각 로직, 공용 상태, 외부 연동 orchestration, 기준 데이터를 관리한다.
- 만드는 기준은 공용 코어 문서의 Manager 규칙을 따른다.
- 필수: 모든 Manager는 `Manager`(`lib/managers/manager.dart`)를 상속하고, `Type`에 `ManagerType`(`lib/managers/manager_types.dart`)의 유형 하나를 적는다.
- `ManagerType`의 값은 기준 데이터형 `ReferenceData`, 보관형 `Keeper`, 외부 연동형 `Integration`, 규칙형 `Rule`, 지휘형 `Conductor`, 헬퍼형 `Helper`, 명령형 `Command`다.
- 명령형 Manager는 `lib/managers/command/` 아래에 두고 8-8을 따른다.
- 헬퍼형 Manager는 `lib/managers/helper/<role>/<role>_helper_manager.dart`에 두고, 클래스 이름을 `<Role>HelperManager`로 짓는다. `helper`는 다른 Manager의 폴더 이름으로 쓰지 않는다.
- Manager는 클래스마다 인스턴스 하나만 둔다. 클래스에 static 필드 `Instance`를 두고 그것으로 얻는다. 쓰는 자리에서 생성자를 부르지 않는다. Manager가 다른 Manager를 쓸 때도 같다. 생성자는 인자를 받지 않는다.
- Manager의 데이터 자료형(Manager가 내놓는 것과 Manager가 가진 상태의 타입)은 그 Manager 폴더의 `<manager_name>_types.dart`에 둔다. `<manager_name>_state.dart`는 두지 않는다. 데이터 Manager는 8-4의 파일 구성을 따른다. `<manager_name>_types.dart`에 둘 수 있는 것과 없는 것은 14-19를 따른다.
- 금지: Panel 조립 코드, Section Widget, 어느 유형에도 해당하지 않는 임시 로직
- Manager는 아래 순서로 만든다.
1. 맡길 책임이 공용 코어 문서의 유형 가운데 무엇인지 먼저 정한다. 정해지지 않으면 Manager로 만들지 않는다. 기준 데이터형이면 아래 2 ~ 3번 대신 8-4의 순서를 따른다. 헬퍼형이면 2번의 경로 대신 위에 적은 헬퍼형의 경로를 쓴다. 밖에서 온 명령을 받는 Manager(명령형)면 2번과 6번 대신 8-8의 순서를 따른다. 나머지 번호는 그대로 지킨다.
2. `lib/managers/<manager_name>/<manager_name>.dart`에 `Manager`를 상속한 클래스를 만들고 `Type`에 그 유형을 적는다. 클래스에 static 필드 `Instance`를 둔다.
3. Manager가 받고 돌려주는 데이터 자료형은 `<manager_name>_types.dart`에 선언한다. Panel의 types 파일을 가져다 쓰지 않는다.
4. Panel 안의 파일을 참조하지 않고 화면을 고치지 않는다. Manager가 돌려준 값과 Manager가 보낸 이벤트의 내용을 Panel의 상태에 담는 것은 Panel 쪽의 일이다. 돌려준 값은 Action이 기록하고, 이벤트의 내용은 구독 Controller가 받아 Action에 넘긴다. 시작 코드의 화면 조작 명령(8-8)은 사람의 입력을 대신 넣는 것이어서 여기에 걸리지 않는다.
5. 외부 연동의 구현은 `lib/core/infra/`에 두고, Manager는 앱 내부의 흐름을 다룬다.
6. 쓰는 쪽은 그 클래스의 `Instance`로 얻어 부른다. 부를 수 있는 쪽은 `Action`과 다른 `Manager`다.
7. 작업을 마칠 때 무엇을 넣었고 왜 만들었는지 사용자에게 보고한다 (공용 코어 문서의 Manager 규칙).

### 8-4) `/managers/data`
- 경로: `lib/managers/data/`
- 역할: 기준 데이터를 읽어 들고 있으면서 조회하게 해 주는 데이터 Manager를 둔다.
- `data`는 다른 Manager의 폴더 이름으로 쓰지 않는다.
- 데이터의 모양으로 가른다. 원본 파일의 형식으로 가르지 않는다.
- 행과 열로 된 표는 `DataTableManager`를 상속한 Manager가 맡는다. 표 하나에 Manager 하나를 두고, `TableName`과 `ReadRows`를 적는다.
- 키 하나에 값의 묶음(목록, 중첩된 값)이 붙는 데이터는 묶음 데이터라고 부르고, `JsonDataManager`를 상속한 Manager가 맡는다. 파일 하나에 Manager 하나를 두고, `DataName`, `ReadSource`, `Convert`를 적는다.
- 표의 행은 `DataTableRow`를 상속한 클래스로 만들고 열을 필드로 적는다. 생성자에서 `DataTableRecord`의 `ReadText`, `ReadNumber`, `ReadFlag`로 열을 읽는다.
- `DataTable`은 표마다 상속하지 않는다.
- 데이터 파일은 프로젝트 맨 위의 `assets/text_data/` 아래에 둔다. 표는 `table/`에 CSV로, 묶음 데이터는 `json_data/`에 JSON으로 둔다. 두 폴더는 `pubspec.yaml`에 asset으로 등록되어 있어야 읽힌다. 프레임워크 초기화를 켜고 새 폴더에 만든 프로젝트에는 이미 등록되어 있다. 없으면 등록한다.
- 데이터 파일은 `rootBundle.loadString('assets/text_data/...')`로 읽는다. CSV는 `csv_parser.dart`(`lib/core/services/csv_parser.dart`)의 `ParseCsvRecords`로 읽어 `RecordsFrom`에 넘긴다.
- 묶음 데이터의 파일은 키마다 객체 하나를 둔 JSON이다. 읽은 글자를 `ReadSource`에서 돌려주고, 객체 하나를 타입으로 바꾸는 `Convert`를 적는다.
- 표의 칸에 묶음 데이터의 키를 적어 표와 묶음 데이터를 연결할 수 있다.
- 데이터 Manager는 Manager 클래스마다 static 필드 `Instance` 하나로 둔다. 그 데이터를 쓰는 `Action`과 다른 `Manager`가 쓰기 전에 `Load()`를 부른다. 여러 곳에서 불러도 한 번만 읽는다. 읽다가 멈췄으면 다음 `Load()`가 다시 읽는다.
- 허용: `Action`, 다른 `Manager`에서 호출, 조회에 필요한 가공 결과 보관
- 금지: Panel root 파일, `Section`, `Controller`에서 직접 호출, 자기 데이터 파일을 읽는 것 말고의 외부 호출, 데이터 변경
- 표 하나를 더할 때는 아래 순서로 한다.
1. 프로젝트 맨 위의 `assets/text_data/table/`에 CSV 파일을 둔다. 첫 줄은 열 이름이고, 행을 가리키는 키 열을 하나 둔다.
2. `lib/managers/data/<data_name>/<data_name>_row.dart`에 `DataTableRow`를 상속한 행 클래스를 만든다. 열을 필드로 적고 생성자에서 읽는다. 키 열은 `super(...)`에 넘긴다. `ReadNumber`는 `num`을 돌려준다.
3. 같은 폴더의 `<data_name>_data_manager.dart`에 `DataTableManager`를 상속한 Manager를 만든다. static 필드 `Instance`를 두고, `TableName`을 적고, `ReadRows`에서 파일을 읽어 행으로 바꾼다.
- 묶음 데이터 하나를 더할 때는 아래 순서로 한다.
1. 프로젝트 맨 위의 `assets/text_data/json_data/`에 JSON 파일을 둔다. 맨 바깥은 키마다 객체 하나를 둔 객체다.
2. `lib/managers/data/<data_name>/<data_name>_data_types.dart`에 객체 하나의 타입을 선언한다.
3. 같은 폴더의 `<data_name>_data_manager.dart`에 `JsonDataManager`를 상속한 Manager를 만든다. static 필드 `Instance`를 두고, `DataName`을 적고, `ReadSource`에서 읽은 글자를 돌려주고, `Convert`에서 객체 하나를 타입으로 바꾼다. 값의 형식은 `Convert`에서 확인한다.
- 읽을 때는 `Instance`로 얻고, 쓰기 전에 `Load()`를 부른다. `Load()` 전에 읽으면 멈춘다. 표는 `Table`의 `Get`, `Find`, `Has`, `Rows`, `Keys`로, 묶음 데이터는 Manager의 `Get`, `Find`, `Has`, `Keys`로 읽는다. `Get`은 없는 키면 멈추고 `Find`는 null을 돌려준다.
- 값이 빠졌거나 형식이 틀린 표의 칸은 `Load()`에서 표, 행, 열을 알리며 멈춘다. 빈 칸을 허용하는 열은 `ReadOptionalText`, `ReadOptionalNumber`, `ReadOptionalFlag`로 읽는다. `ReadFlag`는 `true`, `false`, `1`, `0`을 받고 대소문자를 가리지 않는다. CSV에서 칸이 모두 빈 줄은 건너뛰고, 칸이 모자란 줄은 빈 칸으로 채운다.
- `rootBundle`은 `package:flutter/services.dart`의 것이다. 테스트에서 `Load()`를 부르려면 먼저 `TestWidgetsFlutterBinding.ensureInitialized()`를 부른다.

### 8-5) `/define`
- 경로: `lib/define/`
- 역할: 주인이 하나로 정해지지 않는 데이터 자료형과 고정된 정의를 모은다. 두는 기준은 공용 코어 문서의 `define` 경계를 따른다.
- Panel이 밖에 내놓는 입력과 결과의 자료형은 `define`에 두지 않는다. 그 Panel의 `Interface` 파일을 권장한다.
- 파일은 주제별로 나누고 `<subject>_types.dart`로 이름 짓는다.
- 허용: 클래스 선언(생성자, `copyWith`, 값 비교 포함), enum, 식별자나 키처럼 뜻이 고정된 상수
- 금지: 그 밖의 함수, Widget 선언, 다른 계층 import, 바꿀 수 있는 설정 값과 정책성 상수(`lib/core/config/`에 둔다), 사용자에게 보이는 문자열(`lib/core/localization/`에 둔다)

### 8-6) Manager 예시
규칙형 Manager다. import는 줄였다.

```dart
// lib/managers/cart_rule_manager/cart_rule_manager_types.dart
class CartLine
{
  final num UnitPrice;
  final num Count;

  const CartLine(this.UnitPrice, this.Count);
}

// lib/managers/cart_rule_manager/cart_rule_manager.dart
class CartRuleManager extends Manager
{
  static final CartRuleManager Instance = CartRuleManager();

  @override
  ManagerType get Type
  {
    return ManagerType.Rule;
  }

  // 어디서 물어도 같은 합계다.
  num Total(List<CartLine> Lines)
  {
    return Lines.fold<num>(0, (Sum, Line) => Sum + Line.UnitPrice * Line.Count);
  }
}

// Action에서
final Total = CartRuleManager.Instance.Total(Lines);
```

### 8-7) 데이터 Manager 예시
몬스터 표의 `DropTid` 칸이 드롭 묶음 데이터의 키를 가리킨다. `rootBundle`을 가져오는 줄 말고의 import는 줄였다.

`assets/text_data/table/monsters.csv`

```text
Id,Name,Level,DropTid
dragon,Dragon,50,drop_rare
```

`assets/text_data/json_data/drops.json`

```json
{
  "drop_rare": { "Items": ["gem", "seed"], "Gold": [10, 50] }
}
```

```dart
// lib/managers/data/monster/monster_row.dart
class MonsterRow extends DataTableRow
{
  final String Name;
  final num Level;
  // 이 몬스터가 쓰는 드롭 데이터의 키.
  final String DropTid;

  MonsterRow(DataTableRecord Source)
      : Name = Source.ReadText('Name'),
        Level = Source.ReadNumber('Level'),
        DropTid = Source.ReadText('DropTid'),
        super(Source.ReadText('Id'));
}

// lib/managers/data/monster/monster_data_manager.dart
import 'package:flutter/services.dart';

class MonsterDataManager extends DataTableManager<MonsterRow>
{
  static final MonsterDataManager Instance = MonsterDataManager();

  @override
  String get TableName
  {
    return 'monsters';
  }

  @override
  Future<List<MonsterRow>> ReadRows() async
  {
    final Text = await rootBundle.loadString('assets/text_data/table/monsters.csv');

    return RecordsFrom(ParseCsvRecords(Text)).map((Source) => MonsterRow(Source)).toList();
  }
}

// lib/managers/data/drop/drop_data_types.dart
class DropInfo
{
  final List<String> Items;
  final List<num> Gold;

  const DropInfo(this.Items, this.Gold);
}

// lib/managers/data/drop/drop_data_manager.dart
import 'package:flutter/services.dart';

class DropDataManager extends JsonDataManager<DropInfo>
{
  static final DropDataManager Instance = DropDataManager();

  @override
  String get DataName
  {
    return 'drops';
  }

  @override
  Future<String> ReadSource()
  {
    return rootBundle.loadString('assets/text_data/json_data/drops.json');
  }

  @override
  DropInfo Convert(String Key, Map<String, Object?> Entry)
  {
    return DropInfo(List<String>.from(Entry['Items'] as List), List<num>.from(Entry['Gold'] as List));
  }
}

// Action에서
await MonsterDataManager.Instance.Load();
await DropDataManager.Instance.Load();

final Monster = MonsterDataManager.Instance.Table.Get('dragon');
final Drop = DropDataManager.Instance.Get(Monster.DropTid);
```

### 8-8) `/managers/command`
- 경로: `lib/managers/command/`
- 역할: 밖에서 온 명령을 받는 Manager(명령형)를 둔다. 에이전트나 다른 프로그램이 앱 실행 파일에 `call`을 붙여 부르면 여기의 명령이 실행된다.
- 밖에서 부르는 꼴은 하나다.
  - `<앱> call --list`: 명령의 목록 (이름, 설명, 인자)
  - `<앱> call <명령> [--<인자>=<값>]... [--json <객체>] [--standalone]`: 명령 하나
  - 예: `<앱> call Screen.Fill --Target=Title --Value=안녕`
- `<앱>`은 빌드한 실행 파일이다. 빌드가 끝날 때 나오는 경로에 있다. 개발용 빌드(debug, profile)와 배포용 빌드(release)가 있고, Windows의 debug 빌드는 `flutter build windows --debug`로 만들어 `build\windows\x64\runner\Debug\<프로젝트 이름>.exe`에 나온다. `flutter run`으로 띄운 앱도 이 debug 실행 파일이어서, 띄워 둔 채로 같은 파일에 `call`을 붙여 부른다.
- 인자는 `--<인자>=<값>`으로 적는다. 인자의 이름은 대소문자를 가린다. `--json`은 인자 전부를 JSON 객체 하나로 준다.
- 떠 있는 앱이 통로를 열어 두었으면 명령은 그 앱으로 넘어가서 그 앱의 화면과 상태를 상대로 실행된다. 아니면 그 실행에서 창 없이 처리된다. 이때는 화면이 없고 메모리에 든 상태도 없다. `--standalone`을 붙이면 넘기지 않고 그 실행에서 처리한다.
- 창 없이 처리된 명령이 파일을 바꿔도 떠 있는 앱은 알지 못한다.
- 답은 표준 출력의 JSON 한 줄이다. 성공이면 `Ok`가 `true`이고 `Result`에 값이, 실패면 `Ok`가 `false`이고 `Error`에 까닭이 온다. `Via`는 떠 있는 앱이 처리했으면 `running`, 그 실행이 처리했으면 `standalone`이다. 개발용 빌드에서는 답의 앞에 Dart VM이 낸 줄이 오므로, 받는 쪽은 `{`로 시작하는 줄을 읽는다.
- 종료 코드는 성공 0, 실패 1이다. 없는 명령과 정의와 다른 인자도 실패(1)다. 쓰는 법이 틀리면(값이 없는 `--<인자>`, 객체가 아닌 `--json`, 명령 이름 없음, 명령 이름 뒤에 `--` 없이 온 글자) 2이고 답에 `Via` 대신 `Usage`가 온다.
- 통로는 개발용 빌드에서 열린다. 배포용 빌드에서는 `lib/core/config/command_profile.dart`의 `OpenChannelInReleaseBuild`가 `true`일 때만 열린다. 통로가 열려 있으면 같은 사용자의 다른 프로그램이 이 앱에 명령을 보낼 수 있다. 배포용 빌드에서 켤지는 사용자에게 묻고 정한다.
- 개발용 빌드와 배포용 빌드는 서로 다른 통로를 쓴다. 같은 앱이 둘 떠 있으면 먼저 뜬 쪽만 통로를 가진다.
- Windows에서 앱의 실행 파일은 창 프로그램이다. 출력을 받아 가며 실행하는 쪽(대부분의 에이전트 실행기, Git Bash)은 답을 받지만, PowerShell에서 직접 부르면 끝나기를 기다리지 않는다. PowerShell에서는 `| Out-String`을 붙여 받는다.
- 떠 있는 앱으로 넘어간 명령은 그 앱의 프로세스에서 돈다. 상대 경로는 부른 쪽이 아니라 그 앱의 현재 폴더를 기준으로 풀린다. 그래서 폴더나 파일을 가리키는 인자는 절대 경로만 받는다. 바탕 파일은 이것을 보지 않으므로 `Run`에서 확인하고, 아니면 오류를 던진다.
- 시작 코드가 넣어 둔 파일은 여섯이다. `command_manager.dart`(뿌리 클래스), `command_manager_types.dart`(명령의 정의와 오류의 자료형), `command_manager_map.dart`(등록 목록), `command_call.dart`(받은 요청을 등록된 명령에 넘기는 함수), `command_arguments.dart`(실행 인자를 요청으로 읽는 함수), `screen_command_manager/screen_command_manager.dart`(화면을 조작하는 명령). 등록 목록을 뺀 다섯을 이 폴더의 바탕 파일이라고 부른다.
- 앱을 만들면서 고치는 것은 등록 목록 하나다. 바탕 파일, `lib/managers/manager_events.dart`, `lib/core/infra/`의 `command_channel.dart`와 `screen_operator.dart`는 7-1의 `lib/app/command/`처럼 그대로 둔다. `lib/core/config/command_profile.dart`는 값만 바꾼다.
- `command`는 다른 Manager의 폴더 이름으로 쓰지 않는다.
- 명령 Manager 하나를 더할 때는 아래 순서로 한다.
1. `lib/managers/command/<name>_command_manager/<name>_command_manager.dart`에 `CommandManager`를 상속한 클래스 `<Name>CommandManager`를 만들고 static 필드 `Instance`를 둔다. 유형은 뿌리 클래스가 명령형(`Command`)으로 적어 두었으므로 다시 적지 않는다.
2. `Commands`에 이 Manager가 맡는 명령을 적는다. 명령마다 키(명령의 이름)에 `CommandSpec` 하나를 적는다. 거기에 `Summary`(하는 일 한 줄), `Args`(인자마다 `CommandArgSpec`으로 종류 `Kind`와 설명 `Summary`, 적지 않아도 되는 인자면 `IsOptional`), `Run`(실행할 함수)을 함께 적는다. 인자의 종류는 `CommandArgKind`의 `Text`, `Number`, `Flag`, `Json`이다. 인자가 없는 명령도 `Args`에 빈 Map을 적는다. Manager 하나가 명령 여러 개를 맡을 수 있다.
3. `command_manager_map.dart`에 import 한 줄을 더하고, 목록에 클래스 이름을 키로 한 항목 하나를 더한다. 목록에 없는 Manager의 명령은 밖에서 닿지 않는다.
4. 밖에서는 `<목록의 키에서 CommandManager를 뗀 것>.<명령의 키>`로 부른다. `NoteCommandManager`의 `Show`는 `Note.Show`다.
- 명령의 설명과 인자는 그 명령 Manager의 `Commands`에만 적는다. 명령의 목록을 다른 파일에 따로 적지 않는다. 목록은 `<앱> call --list`가 등록된 Manager에서 뽑는다.
- `Summary`와 명령이 던지는 오류의 문장은 화면에 나오는 글이 아니므로 `strings.dart`에 두지 않는다.
- 인자는 정의와 견준 뒤에 `Run`에 온다. 정의에 없는 인자, 빠진 인자, 종류가 다른 인자는 `Run`에 닿기 전에 거절된다. 실행 인자로 온 글자는 정의의 종류로 바뀌어 온다 (`Number`는 `num`, `Flag`는 `bool`).
- 인자와 `Run`이 돌려주는 값은 JSON으로 옮길 수 있는 데이터여야 한다 (글자, 숫자, 참거짓, null과 그것들의 List, Map). 클래스 인스턴스는 넘기지 않는다. `Run`은 Future를 돌려줘도 된다.
- 명령이 실패했으면 `Run`에서 `CommandError`(`command_manager_types.dart`)를 던진다. 그 `Message`가 답의 `Error`로 간다. 실패를 값으로 돌려주면 밖에서는 성공으로 보인다.
- 명령 Manager는 받아서 시킨다. 앱의 일(데이터를 읽고 바꾸는 것, 외부 연동의 순서)은 그 일을 맡은 Manager를 `Instance`로 얻어 직접 불러서 한다. 다른 Manager에게 이벤트로 시키지 않는다.
- 다른 Manager와 달리 명령 Manager는 `lib/core/infra/`와 `lib/core/services/`의 것을 직접 부르지 않고, 그 일을 맡은 Manager를 거친다. 시작 코드의 `ScreenCommandManager`가 `screen_operator.dart`를 부르는 것만 예외다. 앱에서 만든 Manager는 유형이 무엇이든 `screen_operator.dart`를 부르지 않는다.
- 명령(`Commands`의 `Run`)을 실행하는 것은 `command_call.dart`뿐이다. `Controller`, `Action`, 다른 Manager는 명령 Manager를 부르지 않는다. 같은 일이 필요하면 그 일을 맡은 Manager를 부른다.
- 명령의 종류가 늘면 `CommandManager`를 상속한 바탕 클래스를 종류별로 `lib/managers/command/` 바로 아래에 두고, 명령 Manager가 그것을 상속할 수 있다.
- 화면을 조작하는 명령은 시작 코드의 `ScreenCommandManager`가 맡는다. `Screen.Read`는 지금 화면에서 이름표가 붙은 요소를 모두 읽고, `Screen.Fill`은 입력 요소에 값을 넣고(체크박스와 스위치는 `true` 또는 `false`, 라디오는 `true`, `DropdownButton`은 선택지의 값. 라디오를 끄려면 같은 묶음의 다른 라디오를 켠다), `Screen.Click`은 요소를 누른다. 조작은 사람이 한 것과 같은 길(Section -> UIStateEdit의 setter 또는 Action)을 지난다.
- 누르면 선택지가 뜨는 그 밖의 위젯(`PopupMenuButton` 등)은 `Screen.Click`으로 연 뒤, 뜬 선택지를 다시 `Screen.Click`으로 누른다. 그래서 선택지에도 이름표를 단다.
- 화면 조작 명령은 사람이 할 수 있는 것만 한다. 꺼져 있는 요소와 다른 것에 가려진 요소(겹쳐 뜬 `LayeredPanel` 뒤의 요소 등)는 조작하지 않고 실패로 답한다. 없는 요소, 이름이 겹친 요소, 값을 받지 않는 요소, 없는 선택지, 체크박스와 라디오가 받지 않는 값도 실패다. 창 없이 처리될 때는 다룰 화면이 없으므로 화면 조작 명령은 모두 실패다.
- 지금 화면은 지금 그리고 있는 것이다. 다른 `BasePanel` 밑에 깔려 그리지 않는 `BasePanel`의 요소, 고르지 않은 탭의 요소, 긴 목록에서 아직 만들어지지 않은 줄의 요소는 읽히지 않고, 없는 요소로 답한다. 만들어져 있지만 화면 밖으로 밀려난 요소는 보이는 자리로 옮겨서 조작한다.
- 화면 조작 명령이 다루는 것은 이름표(`ue-name`)가 붙은 요소다 (12절). 같은 이름의 요소가 화면에 여럿이면 `<Section 이름>/<이름>`으로 고른다.
- 명령에서 화면까지의 흐름은 아래와 같다.
```text
<앱> call <명령>
-> app/command/command_mode             (떠 있는 앱이 통로를 열어 두었으면 넘기고, 아니면 그 실행에서 처리한다)
-> managers/command/command_call        (인자를 정의와 견준다)
-> <Name>CommandManager의 Commands.Run
-> 일을 맡은 Manager                      (화면에 알릴 것이 있으면 Emit)
-> 구독 Controller                      (받은 이벤트를 메인 Controller가 건넨 묶인 Action에 넘긴다)
-> Action                               (받을지, 어느 칸에 어떻게 보일지 정해 UIStateEdit로 기록한다)
-> 화면에 보일 값을 정하는 Action       (구독 Controller가 이어서 부른다)
-> 메인 Controller가 보관하는 상태가 바뀐다
-> Section re-render                    (자기 상태의 칸을 그대로 그린다)
```
- Manager가 화면에 알릴 일은 이벤트로 보낸다. 보내는 Manager는 클래스에 `with ManagerEvents`(`lib/managers/manager_events.dart`)를 붙이고 `Emit(이벤트 이름, 내용)`을 부른다. 명령 Manager는 뿌리 클래스에 이미 붙어 있다. 듣는 쪽은 `SubscribeManagerEvent<내용의 타입>(이벤트 이름, 받을 함수)`로 듣는다 (13절). 이 함수는 듣기를 멈추는 함수를 돌려준다. 창 없이 실행됐으면 듣는 쪽이 없어서 이벤트는 아무 데도 가지 않는다.
- 화면으로 보내는 이벤트는 아래를 지킨다.
  - 이벤트를 정하고 보내는 것은 Manager다. 이벤트 이름은 보내는 쪽과 듣는 쪽이 함께 쓰는 고정된 이름이므로 `lib/define/`에 두고, 내용의 자료형은 보내는 Manager의 types 파일에 둔다. 화면 쪽의 파일(`Controller`, `Action`, Section)과 `core`, `lib/app/`은 이벤트를 만들어 보내지 않는다.
  - 이벤트 하나는 Manager 하나가 보낸다. 이름은 `<Emit을 부르는 Manager의 이름>.<이벤트의 이름>`으로 짓는다 (`NoteCommandManager.Shown`).
  - 데이터가 바뀐 것은 그 데이터를 가진 Manager가 알린다. 명령 Manager는 주인이 따로 없는 것만 직접 보낸다. 그래야 명령이 바꿨든 화면이 바꿨든 같은 이벤트로 화면이 맞는다.
  - Manager는 무엇을 보여줄지(이벤트의 이름과 내용)만 보낸다. 어느 요소에 어떻게 보여줄지는 듣는 Panel이 정한다 (구독 Controller가 받은 이벤트를 Action에 넘기고, Action이 정해 기록한다). 이벤트로 `Controller`에게 일을 시키지 않는다. 일은 Manager가 한다.
  - 이벤트는 그 순간 듣고 있는 쪽에게만 가고 쌓이지 않는다. 화면에 없는 동안 온 내용이 나중에도 보여야 하면 보관형 Manager가 들고 있고, Panel이 뜰 때 읽는다.
- 금지: 명령을 더하려고 `main.dart`의 갈림, `lib/app/command/`의 파일이나 이 폴더의 바탕 파일을 고치는 것, 명령을 받는 통로를 따로 여는 것

## 9) `/panels` 경계
- 경로: `lib/panels/`
- 역할: 사용자와 직접 만나는 화면 구현의 주 경계다.
- 모든 사용자 화면 구현은 여기에서 시작한다.
- `base/`는 route 대상 패널만 둔다.
- `layered/`는 오버레이 전용 패널만 둔다.
- 금지: 한 Panel 내부 구현을 다른 Panel에서 직접 끌어다 쓰는 패턴
- 기본 구조에 `shared/`를 미리 두지 않는다.
- 실제 반복이 검증된 경우에만 별도 공용 시각 조각 경로를 예외적으로 추가할 수 있다.

## 10) BasePanel 규칙
- 경로: `lib/panels/base/<base_panel_name>/`
- 각 `BasePanel`은 최소한 `<base_panel_name>_panel.dart`, `controller/`, `sections/`를 가진다.
- `<base_panel_name>_panel.dart`는 해당 `BasePanel`의 최종 화면 셸이자 Section 조립 지점이다.
- `<base_panel_name>_panel.dart`는 `Controller`가 내려준 상태와 고정 글자, UIStateEdit, 묶음 클래스, `LayeredPanel`에 넘길 `Bindings`(Controller가 만든 것과 layered stack 항목의 함수)만 사용한다. UIStateEdit와 묶음 클래스, 그 Section의 상태를 각 Section의 생성자에 넘긴다 (13절).
- `<base_panel_name>_panel.dart`는 Action 클래스, `Manager`, `core/infra`를 직접 호출하지 않는다.
- `<base_panel_name>_panel.dart`는 필요 시 자기 하위 `LayeredPanel` stack를 렌더하기 위해 `PanelLayerHost`를 사용할 수 있다.
- layered stack은 그 `BasePanel` 상태의 칸(Panel 자체의 칸)이고, Controller가 보관한다. 여닫는 것은 UIStateEdit로 기록한다. `<base_panel_name>_panel.dart`는 소유하지 않는다.
- 독립 route 진입점이 필요한 화면은 보통 독립 `BasePanel`로 본다.
- `BasePanel` 전환은 직접 router 파일을 건드리는 방식이 아니라 `Controller -> AppNavigator` 흐름으로 처리한다.
- router builder가 직접 Section을 조립하지 않는다.
- 웬만하면 각 `BasePanel` 옆에 `<base_panel_name>_interface.dart`를 두고 route 입력과 공개 props shape를 분리하는 것을 권장한다.

### 10-1) `BasePanel` 인터페이스 예시
```dart
class WorkspaceBasePanelRouteParams
{
  final String WorkspaceId;

  const WorkspaceBasePanelRouteParams({
    required this.WorkspaceId,
  });
}

class WorkspaceBasePanelProps
{
  final WorkspaceBasePanelRouteParams RouteParams;

  const WorkspaceBasePanelProps({
    required this.RouteParams,
  });
}
```

## 11) LayeredPanel 규칙
- 경로: `lib/panels/layered/<layered_panel_name>/`
- `LayeredPanel`은 `BasePanel` 위에 표시되는 오버레이 전용 패널이다.
- `LayeredPanel`은 route 대상이 아니다.
- `LayeredPanel`은 현재 활성 `BasePanel`의 layered stack 항목으로만 열리고 닫힌다.
- 하나의 `LayeredPanel` 구현은 여러 `BasePanel`에서 재사용할 수 있다.
- `LayeredPanel`은 특정 `BasePanel`에 강결합하지 않는다.
- 각 `LayeredPanel`은 최소한 `<layered_panel_name>_panel.dart`, `controller/`, `sections/`를 가진다.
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
- 웬만하면 각 `LayeredPanel` 옆에 `<layered_panel_name>_interface.dart`를 두고 `Payload`, `Result`, `Bindings`를 분리하는 것을 권장한다.

### 11-1) `LayeredPanel` 인터페이스 예시
```dart
import 'package:<app_name>/app/panel_layer/panel_layer_types.dart';

class ConfirmLayeredPanelPayload
{
  final String Title;
  final String Message;

  const ConfirmLayeredPanelPayload({
    required this.Title,
    required this.Message,
  });
}

class ConfirmLayeredPanelBindings
{
  final void Function() OnComplete;
  final void Function(LayeredCloseReason Reason) OnRequestClose;

  const ConfirmLayeredPanelBindings({
    required this.OnComplete,
    required this.OnRequestClose,
  });
}
```
- 확인은 `OnComplete()`, 취소는 `OnRequestClose(LayeredCloseReason.Cancel)`로 알린다. 확인 창처럼 돌려줄 값이 없으면 `Result` 자료형은 두지 않는다.
- `LayeredPanel`의 버튼이 답을 보내는 것도 그 Panel의 Action이 한다. Action은 화면 요청(`Complete`, `RequestClose`)을 하고, 그 Panel의 Controller가 그 요청을 자기가 받은 `Bindings`의 `OnComplete`, `OnRequestClose`로 잇는다. 기억할 것이 없는 `LayeredPanel`은 `state/`와 UIState 파일을 두지 않는다. Context의 상태 읽기는 받은 `Payload`를 돌려주고, UIStateEdit의 자료형은 `Null`로 적고 `null`을 넘긴다. 이때 Context의 자료형은 types 파일에 둔다. root와 Section은 받은 `Payload`의 칸을 그대로 그린다.

## 12) Section / Fragment / Tab 규칙
- 경로: `lib/panels/base/<base_panel_name>/sections/<section_name>/`
- 기본 파일:
- `<section_name>_section.dart`
- 필요 시 `fragments/*.dart`
- `<section_name>_section.dart`는 실제 Widget 렌더링과 이벤트 바인딩을 담당한다.
- Section constructor props 타입은 `<section_name>_section.dart` 안에 둔다.
- `<section_name>_view_model.dart`는 기본 생성하지 않는다.
- Section은 root가 건넨 자기 상태(`<SectionName>SectionState`)를 생성자로 받아 칸의 값을 그대로 그린다. 계산하지 않는다 (공용 코어 문서 9절). 사용자 이벤트는 생성자로 받은 그 Panel의 두 묶음, UIStateEdit(`<BasePanelName>UIStateEdit`)의 setter나 묶음 클래스(`<BasePanelName>Actions`)의 메서드에 연결한다 (13절).
- Fragment는 두 묶음을 받지 않는다. 그 Section이 setter나 묶음의 메서드로 만들어 건넨 함수를 부른다.
- Section은 Action 클래스, `Manager`, `core/infra`, 외부 연동을 직접 호출하지 않는다. Controller의 다른 함수를 가져다 부르지 않는다.
- Section은 상태를 갖지 않는다. 화면에 그리는 값을 `setState`로 들고 있지 않는다. 입력칸의 `TextEditingController`, `FocusNode`, `ScrollController`처럼 위젯을 다루는 도구는 상태가 아니고, 이것을 두려고 `StatefulWidget`을 쓸 수 있다. 입력칸의 글은 생성자로 받은 값을 따른다. 받은 값이 바뀌면 글을 맞추고, 사용자가 입력하면 UIStateEdit로 기록한다.
- Section 폴더 안에서 Widget `build(...)`는 Section과 Fragment 파일에만 둔다.
- Panel root와 Section root에는 메타를 둔다. Flutter의 `Semantics` 위젯으로 감싸서 단다. Panel root는 `Semantics(identifier: 'ue-page:<그 Panel의 이름>', child: …)`, Section root는 `Semantics(identifier: 'ue-component:<그 Section의 이름>', child: …)`다. 화면 조작 명령(8-8)은 요소를 읽을 때 이 두 이름을 함께 알려 주고, 같은 이름의 요소가 여럿일 때 고르는 데는 Section의 이름을 쓴다.
- 사용자가 조작하는 요소(입력칸, 고르는 칸, 체크박스, 라디오, 버튼)와 상태에 따라 바뀌는 글(결과, 오류, 개수)에는 이름표를 단다. 그 위젯 하나를 `Semantics(identifier: 'ue-name:<이름>', child: …)`로 감싼다. 여러 요소를 묶어서 감싸지 않는다. 화면 조작 명령이 이 이름으로 요소를 찾는다. 이름은 `PascalCase`로 짓고 한 Section 안에서 겹치지 않게 한다. 목록의 줄마다 있는 요소는 이름에 그 줄의 키를 붙인다 (`Remove.<키>`). 붙인 키까지가 이름이다. 키는 `PascalCase`가 아니어도 된다. 이름에 `/`는 쓰지 않는다. 이 이름표는 State의 칸 묶음 이름으로도 쓴다 (13절).
- Tab, accordion, 조건부 Fragment 전환은 overlay가 아니라 Panel 내부 표시 조각이다.
- Panel 내부 상태에 따라 교체되는 탭 조각, Fragment, 조건부 Section은 `LayeredPanel`이 아니다.

## 13) Controller 규칙
- 경로: `lib/panels/base/<base_panel_name>/controller/`
- 기준 파일:
- `<base_panel_name>_controller.dart`: 필수
- `<base_panel_name>_ui_state.dart`: 상태를 기록하는 setter 묶음(UIStateEdit). 상태가 있으면 둔다.
- `state/<base_panel_name>_state.dart`, `state/<section_name>_section_state.dart`: 상태의 정의. 상태가 있으면 둔다.
- `<base_panel_name>_types.dart`: 표시용 타입, 상태의 칸에 담기는 자료형, 화면 요청의 모양이 있을 때
- `<base_panel_name>_action_map.dart`: Action 묶음 클래스(그 Panel의 등록표). Action이 있으면 둔다.
- `actions/<area>/*.dart`: Action 클래스. 동사 하나에 하나
- `<base_panel_name>_controller.dart`는 그 Panel의 상태와 Action을 관장한다. 상태: Panel 상태를 보관하고, 바꾸는 길을 UIStateEdit로 내놓고, 상태를 계산 없이 그대로 내려준다. Action: 묶음 클래스를 만들어 내놓고, 사용자 행동이 아닌 일은 Action을 불러 시작한다.
- Controller는 Manager를 부르지 않는다. 예외는 없다. Manager를 부르는 일은 모두 Action이 한다.
- `<base_panel_name>_types.dart`는 Panel이 쓰는 데이터 자료형을 모은다. 표시용 구조체, enum, 상태의 칸에 담기는 자료형(확인 결과 등)이 여기에 해당한다. 클래스 선언에 딸린 생성자, `copyWith`, 값 비교는 선언의 일부로 본다. 생성자 인자의 기본값으로 초기값을 적는 것도 선언의 일부로 본다. 그 밖의 함수는 두지 않는다. Panel 상태의 모양은 State 파일에 둔다.
- 화면 요청의 모양(`<BasePanelName>Screen`)도 `<base_panel_name>_types.dart`에 둔다. 그 화면의 실패 까닭이 필요하면 `ActionProblem`을 상속한 클래스로 여기에 적는다.
- 상태: Controller는 `ChangeNotifier`를 상속하고, Panel 상태 하나를 필드로 보관한다. 밖에는 읽기만 내놓는다. 상태를 바꾸는 함수(`_Change`)는 하나이고 Controller 안에만 둔다. `_Change`는 지금 상태로 다음 상태를 만드는 함수를 받아, 다음 상태를 필드에 넣고 `notifyListeners()`를 부른다. 다음 상태가 지금 상태와 같은 객체(`identical`)면 알리지 않는다. `dispose()` 뒤에는 바꾸지도 알리지도 않는다 (닫힌 뒤에 끝난 Action이 기록할 수 있다).
- Panel root는 `StatefulWidget`이다. `initState`에서 Controller를 만들고, `dispose`에서 Controller의 `dispose()`를 부른다. `build`는 `ListenableBuilder(listenable: <Controller>, builder: …)`로 감싸서, 상태가 바뀌면 다시 그린다. 위젯이 새 입력(`Payload`, `Bindings` 등)을 받으면 `didUpdateWidget`에서 Controller에 넘긴다.
- State 파일(`state/`)은 공용 코어 문서 11-2를 따른다. `<section_name>_section_state.dart`에는 그 Section의 상태 클래스(`<SectionName>SectionState`)를, `<base_panel_name>_state.dart`에는 Section 상태들과 Panel 자체의 칸을 모은 클래스(`<BasePanelName>State`)를 둔다. 필드는 `final`이고 생성자는 const이며, 생성자 인자의 기본값이 처음 값이다. 생성자, `copyWith`, 값 비교 말고의 함수는 두지 않는다. Panel 상태 안에서 Section 상태의 필드 이름은 그 Section의 클래스 이름이다 (`type_picker_section.dart`의 `TypePickerSection`이면 `state/type_picker_section_state.dart`의 `TypePickerSectionState`, 필드 `TypePickerSection`).
- 요소 하나의 묶음은 이름 붙은 필드의 record로 적는다 (`final ({String Value}) ProjectName;`).
- 칸의 묶음 이름은 그 요소의 이름표(`ue-name`)다 (12절). 이름에 줄의 키를 붙인 요소(`Remove.<키>`)는 키를 뺀 이름(`Remove`)으로 묶음 하나를 둔다.
- UIStateEdit(`<base_panel_name>_ui_state.dart`): 묶음 클래스 `<BasePanelName>UIStateEdit`는 Controller가 건넨 바꾸는 함수로 만든다. `Panel`과 Section 이름마다 필드를 하나씩 두고, 각 필드는 그 칸의 setter를 메서드로 가진 클래스다 (`<BasePanelName>PanelEdit`, `<SectionName>SectionEdit`). setter 이름은 `Set`으로 시작한다. Action이 받는 Context의 자료형(`typedef <BasePanelName>ActionContext = ActionContext<…>;`)도 이 파일에 둔다. Context의 자료형은 State와 UIStateEdit를 가리키므로 types 파일에 두지 않는다. types 파일은 State 파일과 UIState 파일을 가져오지 않는다.
- Action의 결과, 실패의 까닭, 상위 클래스, Context는 `lib/panels/action.dart`에 있다. 시작 코드가 넣어 둔 대로 둔다.
- `actions/<area>/<verb_object>_action.dart`는 `Action`을 상속한 클래스 하나다. 생성자는 const로 두고 필드에 상태를 두지 않는다. 입구는 `Run`이고 단계 함수는 `_`로 시작하는 메서드다. 결과는 `Success(값)`이나 `Fail(까닭)`으로 돌려준다. 다른 Action을 가져와 부르지 않는다. 한 일에 Action이 여럿 필요하면 부르는 곳(Section의 처리 함수, root, Controller)이 묶음의 메서드를 차례로 부르고, 앞 메서드는 `await`로 기다린다 (공용 코어 문서 11-1).
- 묶음 클래스(`<BasePanelName>Actions`)가 그 Panel의 등록표다. Action마다 메서드 한 줄을 적는다. 메서드는 이름 붙은 인자를 받아 그 Action의 입력 객체를 만들고 `Execute`를 부른다. `actions/`의 영역 폴더마다 한 묶음으로 모아 적고, 묶음 앞에 폴더 이름을 주석으로 단다.
- Controller는 `ActionContext`(`GetState`, `UIStateEdit`, `Screen`)를 만들어 묶음 클래스에 넘긴다. UIStateEdit와 Context는 한 번만 만든다. Context의 상태 읽기는 Controller의 필드를 돌려주므로, 기록한 바로 뒤에 읽어도 기록한 값이 나온다.
- 화면 요청(`<BasePanelName>Screen`)에는 그 Panel의 상태를 바꾸는 것으로 끝나지 않는 것만 둔다. Controller가 채운다. 확인 창 같은 `LayeredPanel`을 layered stack에 넣고(UIStateEdit) 그 답을 Action에 돌려준다. Action이 다른 `BasePanel`로 가야 하면 이것도 화면 요청으로 받아 Controller가 `AppNavigator`를 부른다.
- Panel root는 Controller의 두 묶음(UIStateEdit, 묶음 클래스)과 그 Section의 상태를 각 Section의 생성자에 넘긴다. Section은 그 두 묶음의 메서드만 부른다.
- Controller가 Action을 시작하는 것은 공용 코어 문서 11절이 정한 경우(화면이 열리거나 닫힐 때, 기다림이 끼는 일, 이 Panel이 연 `LayeredPanel`이 `Bindings`로 요청한 일, Manager가 보낸 이벤트를 받은 일)와, Controller가 값을 바꾼 뒤 이어서 부르는 화면에 보일 값의 Action뿐이다.
- 값을 바꾼 것이 뒤따르는 일을 일으키면, 값을 바꾼 곳이 이어서 그 일의 Action을 부른다 (화면에 보일 값을 다시 정하는 Action도). Controller가 값을 지켜보다가 시작하는 것은 기다림이 끼는 일뿐이다. 잠깐 보인 뒤 닫는 표시의 타이머처럼 Manager가 필요 없는 화면의 일은 Controller가 UIStateEdit로 직접 기록하고, 그 값으로 정해지는 칸이 있으면 이어서 그 칸을 정하는 Action을 부른다.
- Section 단위 하위 Controller는 두지 않는다. 일의 흐름은 Action에, 그 Panel의 계산과 도우미는 보조 파일에 둔다.
- Manager가 보낸 이벤트(8-8)는 `Controller`가 듣는다. Action은 그 이벤트가 어떤 명령 때문에 왔는지에 기대지 않고, 받은 내용만으로 상태를 정한다.
- 이벤트를 듣는 Panel은 구독 Controller를 하나 둔다. 구독만 맡는 Controller이고 메인 Controller가 만들어 쓴다. 파일은 `<base_panel_name>_subscription_controller.dart`, 클래스는 `<BasePanelName>SubscriptionController`다 (`LayeredPanel`은 `<layered_panel_name>`으로 짓는다). 이벤트를 듣는 Panel이면 처음부터 둔다.
- 구독 Controller는 그 Panel이 듣는 이벤트를 모두 `SubscribeManagerEvent`로 구독하고, Panel이 사라질 때 듣기를 멈춘다. Panel 상태는 갖지 않는다. 받은 이벤트는 메인 Controller가 건넨 묶인 Action에 넘긴다. 그 값으로 정해지는 화면의 칸이 있으면 이어서 그 칸을 정하는 Action을 부른다. 메인 Controller와 Action은 `SubscribeManagerEvent`를 부르지 않는다.
- 듣는 이벤트가 없는 Panel에는 구독 Controller를 만들지 않는다.
- Widget `build(...)`는 `controller/` 아래에서 허용하지 않는다.
- `Controller`가 직접 Widget tree를 반환하지 않는다.
- `BasePanel` 전환이 필요하면 `Controller`가 `AppNavigator`를 호출한다.
- 현재 Panel 정리나 close animation completion이 필요하면 완료 후 `AppNavigator`를 호출한다.
- `LayeredPanel`의 Controller는 `LayeredPanel` 내부에 같은 패턴으로 둔다. 다만 route/navigation 책임은 갖지 않는다.

## 14) 파일 단위 책임 규칙
### 14-1) `lib/main.dart`, `lib/app/router/*.dart`
- 역할: 앱 시작점, 라우팅 연결, app shell 수준의 최소 wiring
- 허용: app bootstrap, router 정의, `BasePanel` 연결, 전역 theme 적용, 명령으로 실행됐을 때의 갈림 (7-1)
- 금지: `Controller` 직접 작성, `Manager` 직접 작성, entry 비즈니스 로직, 복잡한 Widget 조립

### 14-2) `lib/app/navigation/app_navigator.dart`
- 역할: app-level `BasePanel` 전환 처리
- 허용: route 이동, route 보조 코드, app-level navigation orchestration
- 금지: `LayeredPanel` open/close, Section 비즈니스 로직
- 현재 `BasePanel`의 close animation이나 정리가 필요하면 completion 이후 호출된다.

### 14-3) `lib/app/shell/app_shell.dart`
- 역할: 앱 전역 shell, provider 연결, `BasePanel`이 들어오는 루트 시각 셸
- 허용: shell layout, provider 연결, global theme 연결
- 금지: Panel 도메인 로직, layered stack 상태 소유, Panel import

### 14-4) `lib/app/panel_layer/panel_layer_host.dart`
- 역할: 현재 `BasePanel`이 연 `LayeredPanel` stack를 실제로 렌더링
- 허용: layered stack 렌더링, backdrop, enter/exit 애니메이션 연결, completion 통지, focus/dismiss 연결, anchor 위치 보정
- 금지: route 전환 결정, Panel 도메인 의미 해석
- `PanelLayerHost`는 공용 host일 뿐이며, layered stack의 원본 상태를 소유하지 않는다.

### 14-5) `lib/panels/base/<base_panel_name>/<base_panel_name>_panel.dart`
- 역할: `BasePanel` 최종 화면 셸, Section 조립, layered host 장착 위치
- 허용: Section import, presentation layout 조립, root `Key('<base_panel_name>.panel.root')`, Controller 만들기와 `dispose`, `ListenableBuilder`로 다시 그리기, 두 묶음을 Section의 생성자에 넘기기, `LayeredPanel`에 `Bindings` 넘기기
- 금지: Action 클래스 직접 호출, `Manager` 직접 호출, 외부 연동 호출, `core` import

### 14-6) `lib/panels/layered/<layered_panel_name>/<layered_panel_name>_panel.dart`
- 역할: `LayeredPanel` 최종 화면 셸, Section 조립, layered 전용 표시 구조
- 허용: Section import, layered layout 조립, open/close phase 반영, Controller 만들기와 `dispose`, `ListenableBuilder`로 다시 그리기, 두 묶음을 Section의 생성자에 넘기기
- 금지: route 이동, `AppNavigator` 직접 호출, 특정 `BasePanel` 직접 참조, Action 클래스 직접 호출, `Manager` 직접 호출, `core` import

### 14-7) `lib/panels/base/<base_panel_name>/controller/<base_panel_name>_types.dart`
- 역할: Panel이 쓰는 데이터 자료형 (표시용 구조체, enum, 상태의 칸에 담기는 자료형, 화면 요청, 그 화면의 실패 까닭)
- 허용: 클래스 선언(생성자, `copyWith`, 값 비교 포함), enum, typedef
- 금지: 그 밖의 함수, Panel 상태의 모양(State 파일에 둔다), 자기 Panel의 State 파일과 UIState 파일 import, 생성자 기본값이 아닌 상수(`Controller` 쪽에 둔다), Widget 선언, `BuildContext`, 외부 호출

### 14-8) `lib/panels/base/<base_panel_name>/controller/<base_panel_name>_controller.dart`
- 역할: Panel 상태 보관과 바꾸는 길(`_Change`), 상태를 그대로 내려주기, UIStateEdit와 묶음 클래스 내놓기, 사용자 행동이 아닌 일의 Action 시작, 화면 요청 채우기, navigation 호출
- 허용: `ChangeNotifier` 상속, Panel `Types`, `state/`, UIState 파일 참조, 묶음 클래스와 `lib/panels/action.dart` 참조, `AppNavigator` 호출, `core/config`와 `core/localization` 읽기
- 금지: Manager 호출, 화면에 보일 값의 계산, Widget build, `BuildContext` 의존, `core/infra`와 `core/services` 직접 호출
- layered stack entry 생성 시 `Payload`, `OnComplete`, `OnRequestClose`, 필요 시 결과 이벤트 구독 지점을 함께 구성할 수 있다.

### 14-9) `lib/panels/base/<base_panel_name>/controller/actions/<area>/<verb_object>_action.dart`
- 역할: 동사 하나의 처리 흐름. 입력 검사, 계산(화면에 보일 값 포함), Manager 호출과 그 순서, UIStateEdit로 기록하기, 화면 요청
- 필수: `Action`(`lib/panels/action.dart`)을 상속하고 `Run` 하나를 입구로 둔다. 생성자는 const다. 입력은 타입이 있는 객체 하나다.
- 필수: 결과는 `Success(값)` 또는 `Fail(까닭)`으로 돌려준다 (공용 코어 문서 11-1).
  밖에서 온 명령을 받는 명령 Manager는 반대로 실패하면 오류를 던진다 (8-8).
- 상태를 먼저 바꿔 둔 뒤의 단계가 던질 수 있으면 `Attempt`로 받아서 그 상태를 닫는 기록을 한다.
- 허용: `Manager` 호출, Panel `Types`, `state/`, UIState 파일(Context의 자료형), 보조 파일의 계산 읽기, `core/config`와 `core/localization` 읽기
- 금지: Widget 반환, Section import, 다른 Action import, 필드에 상태 두기, UIStateEdit 말고 다른 길로 상태 바꾸기, `core/infra`와 `core/services` 직접 호출

### 14-10) `lib/panels/base/<base_panel_name>/sections/<section_name>/<section_name>_section.dart`
- 역할: Widget 렌더링, UI 분해, 사용자 이벤트를 UIStateEdit의 setter나 묶음의 메서드에 연결
- 허용: Widget tree, style, `Key`, Fragment 조립, 생성자로 받은 두 묶음의 메서드 부르기, 처리 함수 안에서 그 메서드를 차례로 부르기, 위젯을 다루는 도구(`TextEditingController` 등)를 두려고 쓰는 `StatefulWidget`
- 금지: Action 클래스 직접 호출, `Manager` 직접 호출, 비즈니스 규칙 직접 구현, 화면에 그리는 값을 `setState`로 들고 있기, 화면에 보일 값의 계산
- 필수: 사용자 표시 문자열은 `lib/core/localization/` 리소스를 통해 참조한다.
  Section 파일은 `core`를 직접 import하지 않는다 (의존 허용 매트릭스). 문자열은 Controller가 읽어서 props로 내려준다.

### 14-11) Section props / 표시 타입
- 기본: Section constructor props 타입은 해당 `<section_name>_section.dart` 안에 둔다.
- 역할: Section이 받는 것은 자기 상태(`<SectionName>SectionState`. 기억할 것이 없는 `LayeredPanel`에서는 받은 `Payload`의 칸), Controller 쪽이 문자열 파일에서 읽어 둔 고정 글자, 그 Panel의 두 묶음(UIStateEdit, 묶음 클래스)이다. 사용자 이벤트마다 callback을 받지 않는다.
- 표시용 파생 구조체의 타입은 Panel `Types`에 둔다.
- 허용: Section-local props 타입, 그리기만 하는 Section-local render 보조 함수(계산은 하지 않는다).
- 금지: Section별 `_view_model.dart` 기본 생성, 외부 호출, 저장 규칙 소유, 지금 상태를 보고 기록할지나 어느 칸을 바꿀지 정하는 일(Action이 한다).

### 14-12) `lib/managers/<manager_name>/<manager_name>.dart`
- 역할: 공용 코어 문서의 Manager 유형 가운데 하나에 해당하는 비시각 책임
- 필수: `Manager`를 상속하고 `Type`에 유형을 적는다.
- 금지: Widget 선언, Panel 내부 파일 참조

### 14-13) `lib/managers/data/<data_name>/<data_name>_data_manager.dart`
- 역할: 표 하나 또는 묶음 데이터 파일 하나를 읽어 조회하게 한다
- 필수: 표는 `DataTableManager`를, 묶음 데이터는 `JsonDataManager`를 상속한다.
- 허용: 데이터 파일 읽기, 조회에 필요한 가공 결과 보관
- 금지: 자기 데이터 파일을 읽는 것 말고의 외부 호출, 데이터 변경, Widget 선언

### 14-14) `lib/define/<subject>_types.dart`
- 역할: 주인이 하나로 정해지지 않는 데이터 자료형과 고정된 정의
- 허용: 클래스 선언(생성자, `copyWith`, 값 비교 포함), enum, 식별자나 키처럼 뜻이 고정된 상수
- 금지: 그 밖의 함수, Widget 선언, 다른 계층 import

### 14-15) `lib/panels/base/<base_panel_name>/controller/<base_panel_name>_<responsibility>.dart`
- 역할: 메인 Controller에서 책임 이름으로 떼어 낸 보조 파일. 그 Panel의 Action이 쓰는 계산(화면에 보일 값, 늦게 온 결과를 가르는 값 등)과 도우미를 둔다. 계산한 값을 돌려줄 뿐 기록하지 않는다. 일의 흐름(Action에 둔다)은 두지 않는다.
- 허용과 금지는 메인 Controller와 같다. 다만 화면에 보일 값의 계산은 여기에 둔다(계산한 값을 돌려주기만 한다). 상태 보관과 바꾸는 길(`_Change`), 두 묶음 만들기는 메인 Controller에 남긴다.
- `<base_panel_name>_subscription_controller.dart`는 보조 파일이 아니라 구독 Controller다 (13절).

### 14-16) `lib/panels/base/<base_panel_name>/controller/<base_panel_name>_action_map.dart`
- 역할: 그 Panel의 Action 묶음 클래스(`<BasePanelName>Actions`). 그 Panel의 등록표다.
- 허용: 그 Panel의 Action 클래스 import, Action마다 메서드 한 줄
- 금지: 등록표에 없는 일을 Section에 내놓는 것, Manager 호출, Widget 선언

### 14-17) `<base_panel_name>_interface.dart`, `<layered_panel_name>_interface.dart`
- 역할: Panel이 밖에 내놓는 입력과 결과의 자료형. `BasePanel`은 진입 입력과 props, `LayeredPanel`은 `Payload`, `Result`, `Bindings`다.
- 허용: 클래스 선언(생성자, `copyWith`, 값 비교 포함), enum, `LayeredPanel`이면 그 Panel을 가리키는 식별자 상수(layered stack entry의 `PanelId`에 넣는 값)
- 금지: 그 밖의 함수, Widget 선언, 그 Panel 안에서만 쓰는 자료형 (Panel `Types`에 둔다)
- 필수: 그 `LayeredPanel`을 여는 쪽과 그리는 쪽(`BasePanel` root 파일)은 이 식별자 상수를 가져다 쓴다. 두 쪽 모두 그 문자열을 직접 적지 않는다.

### 14-18) `lib/managers/helper/<role>/<role>_helper_manager.dart`
- 역할: 앱의 내용과 무관하게 여러 곳이 쓰는 도우미 기능. 역할별로 하나씩 둔다.
- 필수: `Manager`를 상속하고 `Type`에 `ManagerType.Helper`를 적는다.
- 금지: Widget 선언, Panel 내부 파일 참조, 앱의 정책이나 데이터에 기대는 로직

### 14-19) `<manager_name>_types.dart`, `<data_name>_row.dart`, `<data_name>_data_types.dart`
- 역할: Manager가 내놓는 데이터 자료형과 Manager가 가진 상태의 타입. `<data_name>_row.dart`는 표의 행 클래스, `<data_name>_data_types.dart`는 묶음 데이터에서 객체 하나의 타입이다.
- 허용: 클래스 선언(생성자, `copyWith`, 값 비교 포함), enum. 행 클래스는 열을 읽는 생성자를 가진다.
- 금지: 그 밖의 함수, 생성자 기본값이 아닌 상태 값과 상수(Manager 파일에 둔다), Widget 선언, Panel의 types 파일 참조

### 14-20) `lib/managers/command/<name>_command_manager/<name>_command_manager.dart`
- 역할: 밖에서 온 명령을 받아 그 일을 맡은 Manager에게 시킨다. 맡는 명령의 설명, 인자, 실행할 함수를 `Commands`에 함께 가진다.
- 필수: `CommandManager`를 상속하고 `command_manager_map.dart`에 올린다.
- 허용: 그 일을 맡은 Manager 호출, `core/config` 읽기, 화면으로 보내는 이벤트(`Emit`)
- 금지: Widget 선언, Panel 내부 파일 참조, `core/infra`와 `core/services` 직접 호출 (시작 코드의 `ScreenCommandManager`가 `screen_operator.dart`를 부르는 것은 예외), 화면의 요소를 지목하는 이벤트, 명령의 목록을 다른 파일에 따로 적는 것, 실패를 값으로 돌려주는 것

### 14-21) `lib/panels/action.dart`
- 역할: 모든 Panel의 Action이 함께 쓰는 것. 결과(`ActionResult`, `Success`, `Fail`), 실패의 까닭(`ActionProblem`, `UnexpectedProblem`), 상위 클래스(`Action`), `Attempt`, `ActionContext`
- 시작 코드가 넣어 둔 대로 둔다. 들어 있는 코드는 달리 방법이 없을 때만 고친다.
- 금지: 특정 Panel의 내용, Widget 선언

### 14-22) `lib/panels/base/<base_panel_name>/controller/state/<section_name>_section_state.dart`, `<base_panel_name>_state.dart`
- 역할: Panel 상태의 정의 (공용 코어 문서 11-2). Section 하나의 상태, 또는 Section 상태들과 Panel 자체의 칸을 모은 Panel의 상태
- 허용: 클래스 선언(`final` 필드, 기본값으로 처음 값을 적은 const 생성자, `copyWith`, 값 비교), 요소의 묶음을 적는 record, 다른 State 파일, Panel types 파일, Manager의 types 파일, `panel_layer_types.dart`, `define`의 자료형 import
- 금지: 그 밖의 함수, Widget 선언, 외부 호출, 자기 Panel의 Controller, UIState 파일, 묶음 클래스, Action import

### 14-23) `lib/panels/base/<base_panel_name>/controller/<base_panel_name>_ui_state.dart`
- 역할: 상태를 기록하는 setter 묶음(`<BasePanelName>UIStateEdit`와 그 안의 `<BasePanelName>PanelEdit`, `<SectionName>SectionEdit`), Action이 받는 Context의 자료형(`<BasePanelName>ActionContext`), setter가 받는 입력의 자료형
- 허용: `state/`와 Panel types 파일 참조, Manager의 types 파일과 `panel_layer_types.dart`의 자료형, `lib/panels/action.dart` 참조
- 금지: Manager 호출, Action import, setter 안의 조건(판단), 기록할 값 만들기, 화면에 보일 값의 계산이나 글 만들기, Widget 선언, `core/infra`와 `core/services` 직접 호출

## 15) Dart / Widget 규칙
- Widget 선언과 `build(...)` 구현은 아래 위치에서만 허용한다.
- `lib/main.dart`
- `lib/app/shell/**/*.dart`
- `lib/app/panel_layer/**/*.dart`
- `lib/panels/base/**/*_panel.dart`
- `lib/panels/base/**/*_section.dart`
- `lib/panels/base/**/*_fragment.dart`
- `lib/panels/layered/**/*_panel.dart`
- `lib/panels/layered/**/*_section.dart`
- `lib/panels/layered/**/*_fragment.dart`
- 그 외의 `Controller`, `UIState`, `State`, `Action`, `Types`, `Manager`, `core`, `define`, `navigation`, `router` 파일에는 Widget 선언과 `build(...)`를 두지 않는다.

## 16) Import / 타입 / 코드젠 규칙
- `dynamic` 남용을 금지한다.
- 타입이 불명확하면 `Object?`와 타입 가드 또는 명시적 모델 타입으로 정리한다.
- 선언만 있고 사용하지 않는 변수, import, 함수는 작업 종료 전 제거한다.
- 다만 시작 코드가 넣어 둔 파일과 폴더는 쓰는 곳이 없어도 지우지 않는다. 프로젝트를 만든 직후에 `lib/`와 `assets/` 아래에 들어 있던 것이 시작 코드다. 그때의 목록을 알 수 없으면 6절 구조도에 자리표시(`<…>`) 없이 적힌 파일과 폴더를 시작 코드로 본다. 저장소에 생성 도구가 남긴 첫 커밋(`Initialize project scaffold`)이 있으면 거기에 든 `lib/`와 `assets/` 아래의 것도 시작 코드다.
- import한 파일과 이름은 모두 실제로 있어야 한다.
- 순환 참조를 금지한다.
- Section 표시용 배열, 탭 구성, 카드 목록, 메뉴 목록 같은 데이터는 Widget tree 안에 직접 박아 두지 않는다.
- `*.g.dart`, `*.freezed.dart` 등 생성 파일은 수동 수정하지 않는다.
- `part`/`part of`는 같은 Panel 경계 안에서만 사용한다.

## 17) 의존 허용 매트릭스
- 허용 줄에 홀로 적은 `BasePanel`, `LayeredPanel`은 그 Panel의 root 파일을 뜻한다. 금지 줄에서는 그 Panel의 모든 파일을 뜻한다. `controller`는 Panel의 `controller/` 폴더에서 types 파일과 `actions/`를 뺀 파일(메인 Controller와 보조 파일, UIState 파일, 묶음 클래스, `state/`의 State 파일 등)을 뜻한다.
- 허용: `main.dart -> AppShell`
- 허용: `main.dart -> router`
- 허용: `main.dart -> app/command`
- 허용: `app/command -> managers/command|core/infra`
- 허용: `router -> BasePanel, BasePanel Interface`
- 허용: `AppNavigator -> router`
- 허용: `main.dart, app -> design`
- 허용: `main.dart, app -> core/config|core/localization`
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
- 허용: `panels, PanelLayerHost -> panel_layer_types`
- 허용: `Panel의 root, controller, actions, types -> 자기 Panel의 types|Interface`
- 허용: `Panel의 types, controller, actions -> lib/panels/action.dart`
- 허용: `actions -> 자기 Panel의 controller 보조 파일` (그 Panel만 쓰는 계산을 읽을 때)
- 허용: `actions -> 자기 Panel의 state|UIState 파일` (상태와 Context의 자료형)
- 허용: `actions -> managers`
- 허용: `actions -> core/config|core/localization`
- 허용: `managers -> managers`
- 허용: `managers -> core`
- 허용: `section -> 자기 Panel의 types|Interface`
- 허용: `section -> 자기 Panel의 묶음 클래스` (생성자로 받는 자료형)
- 허용: `section -> 자기 Panel의 UIState 파일` (생성자로 받는 자료형)
- 허용: `section -> 자기 Panel의 state` (생성자로 받는 자료형)
- 허용: `section -> lib/panels/action.dart` (앞 Action의 결과(`Success`, `Fail`)를 볼 때)
- 허용: `BasePanel, LayeredPanel -> lib/panels/action.dart` (앞 Action의 결과(`Success`, `Fail`)를 볼 때)
- 허용: `모든 계층 -> define`
- 허용: `panels -> design`
- 금지: `router -> controller|actions|managers`
- 금지: `AppShell -> panels`
- 금지: `AppNavigator -> panels|controller`
- 금지: `PanelLayerHost -> controller`
- 금지: `Panel root 파일 -> actions|managers|core`
- 금지: `section -> actions|managers|core`
- 금지: `actions -> 자기 Panel의 다른 actions`
- 금지: `Panel의 types -> 자기 Panel의 state|UIState 파일`
- 금지: `controller -> managers` (Manager의 types 파일에서 자료형을 가져오는 것과, 구독 Controller가 쓰는 `SubscribeManagerEvent`는 뺀다)
- 금지: `controller, actions -> core` (위에서 허용한 `core/config|core/localization`은 뺀다)
- 금지: `controller -> section`
- 금지: `LayeredPanel -> AppNavigator`
- 금지: `LayeredPanel -> 특정 BasePanel 직접 참조`
- 금지: `panel A의 파일 -> panel B의 내부 파일` (panel B의 root 파일과 `Interface` 파일은 내부 파일이 아니다. 그 둘을 가져올 수 있는 쪽은 위의 허용 줄이 정한다)
- 금지: `core -> panels`
- 금지: `core -> managers`
- 금지: `managers -> panels`
- 금지: `managers/command의 Manager -> core/infra|core/services` (시작 코드의 `ScreenCommandManager -> screen_operator.dart`는 뺀다)
- 금지: `define -> 다른 계층`
- 이 목록은 헷갈리기 쉬운 방향을 모은 것이다. 목록에 없는 방향은 본문의 허용과 금지로 판단한다.

## 18) Flutter 라우팅 규칙
- `go_router` 또는 Navigator 2.0 계열을 사용할 수 있다.
- route는 `BasePanel` 선택과 교체를 위한 규칙으로만 사용한다.
- `BasePanel` 내부의 `Section`, `Tab`, 표시 상태 전환은 route로 강제하지 않는다.
- `LayeredPanel`은 route가 아니라 현재 `BasePanel`의 layered stack로 다룬다.
- `BasePanel` 전환은 `Controller -> AppNavigator -> route change` 흐름으로 통일한다.
- 현재 `BasePanel`의 close animation 또는 정리가 필요하면 completion 이후 route 전환을 수행한다.
- route 구조와 `BasePanel` 구조를 1:1로 강제하지 않는다. 다만 독립 진입점은 보통 독립 `BasePanel`로 본다.

## 19) LayeredPanel 분리 기준
- 아래 항목 중 2개 이상이면 기본적으로 `LayeredPanel`로 분리한다.
- barrier, focus trap, dismiss 정책이 필요하다.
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
- `section`: 핵심 Widget 스모크 테스트 권장
- `manager`: 공용 로직 단위 테스트 권장
- 화면의 동작은 앱을 띄운 뒤 화면 조작 명령으로 확인할 수 있다 (8-8). 개발용으로 빌드한 실행 파일을 띄워 두고, 같은 파일에 `call`을 붙여 `Screen.Read`로 읽고, `Screen.Fill`과 `Screen.Click`으로 조작한 뒤, 다시 읽어 결과를 본다. 확인한 뒤에는 띄운 앱을 끈다.
- 완료 기준:
- `dart analyze --fatal-infos`
- `flutter test`
- 위 명령에서 오류, 경고, info가 하나도 없어야 한다. `--fatal-infos`를 붙이면 info 등급만 있어도 실패로 끝난다.
- 정적 검사에 `flutter analyze`를 쓰지 않는다. Windows에서 프로젝트의 경로에 한글이 있으면 검사하기 전에 실패로 끝난다 (종료 코드 255). `dart analyze --fatal-infos`는 같은 검사를 하고 그런 경로에서도 된다.
- `dart analyze --fatal-infos`는 패키지를 받아 오지 않는다. 패키지를 받은 적이 없는 폴더(저장소에서 새로 받은 직후 등)에서는 `flutter pub get`을 먼저 실행한다.
- 프레임워크 초기화를 켜고 새 폴더에 만든 프로젝트에는 `test/widget_test.dart`가 들어 있다. `AppShell`을 띄워 `Strings.ShellDescription` 글자가 보이는지 보는 테스트다. 그 글자가 더 보이지 않게 되면 테스트를 지금의 첫 화면에 맞게 고친다. 지우지 않는다.
- `analysis_options.yaml`에서 이름 린트 둘(`non_constant_identifier_names`, `constant_identifier_names`)은 꺼져 있어야 한다. 이 문서의 `PascalCase` 규칙 때문이다. 프레임워크 초기화를 켜고 새 폴더에 만든 프로젝트에는 이미 꺼져 있다. 켜져 있으면 끄고, 다시 켜지 않는다.

## 21) 생성 시 금지 패턴
- `<base_panel_name>_panel.dart` 없이 router가 화면을 직접 조립하는 구조
- `Section`마다 별도 Controller를 두는 구조
- Controller가 Manager를 부르거나, Manager 함수 하나마다 Action을 하나씩 만드는 구조
- 들어온 값을 그대로 기록하는 일을 Action으로 만드는 구조
- View나 Controller, setter가 화면에 보일 값을 계산하는 구조
- Section이 화면에 그리는 값을 `setState`로 들고 있는 구조
- `Section` 내부에서 외부 SDK 또는 저장소를 직접 호출하는 구조
- `LayeredPanel`을 route처럼 직접 늘어놓는 구조
- Widget build를 Controller, Action, Manager에 섞는 구조
- `LayeredPanel`이 특정 `BasePanel`을 직접 import해 강결합되는 구조
- `BasePanel`과 무관한 전역 자유 overlay를 기본 패턴처럼 남발하는 구조
- 명령을 더하려고 `main.dart`의 갈림, `lib/app/command/`의 파일이나 `lib/managers/command/`의 바탕 파일을 고치는 구조 (명령 Manager를 더한다)
