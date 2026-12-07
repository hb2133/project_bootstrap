# ARCHITECTURE RULES (Panel-Section-Controller Core) V1

## 1) 문서 역할
- 이 문서는 Panel-Section-Controller 기반 프로젝트 구조의 공통 아키텍처 규칙이다.
- 목적은 기획, 디자인, 구현, QA, 리뷰가 같은 화면 좌표계를 기준으로 움직이게 만드는 것이다.
- 이 문서는 플랫폼별 실제 경로를 고정하는 문서가 아니다.
- 실제 디렉터리 배치와 파일 경로는 플랫폼 문서에서 확정한다. 플랫폼 문서는 같은 폴더의 `ARCHITECTURE_RULES_PANEL_SECTION_<플랫폼>_V1.md`다.

## 2) 적용 범위
- 이 문서는 웹, 데스크톱 앱, 모바일 앱, 내부 툴, 워크스페이스형 제품에 공통 적용한다.
- 화면이 여러 route, panel, tab, 상위 z-order panel로 조합되는 제품에 특히 적합하다.
- 이 문서는 특정 프레임워크 전용 문서가 아니다.

## 3) 우선순위
- 1순위: 본 공통 아키텍처 문서
- 2순위: 플랫폼 문서와 그 문서가 가리키는 레이어 문서
- 3순위: 그 밖의 프로젝트 문서
- 4순위: 개별 작업 요구사항
- 플랫폼 문서는 본 문서의 개념을 실제 프로젝트 경로로 매핑하는 문서이며, 본 문서의 핵심 개념을 변경할 수 없다.

## 4) 공통 코딩 컨벤션
- 중괄호는 `Allman brace style`을 사용한다.
- 즉 `{` 는 선언문 또는 조건문의 다음 줄에 둔다.
- 식별자 이름은 기본적으로 `PascalCase`를 사용한다.
- 언어나 프레임워크가 이름을 정해 둔 것은 그 이름을 그대로 쓴다. 범위는 플랫폼 문서를 따른다.
- boolean 조건은 축약형 부정보다 명시형 비교를 우선한다.
- 예: `if(IsReady == false)`
- 파일명, 경로명, 폴더명은 프로젝트와 플랫폼 규칙을 따르되 같은 프로젝트 내부에서는 일관되게 유지한다.
- 주석은 한국어로 쓴다.

## 5) 핵심 원칙
- 최상위 시각 단위는 `Panel`이다.
- Panel 내부 시각 분해 단위는 `Section`이다.
- Panel의 상태와 Action을 관장하는 것은 `Panel Controller`다. 화면이 하는 일(동사)의 처리 흐름은 `Action`이 맡는다.
- `Section`은 기본적으로 시각 조각이며 독립 로직 단위가 아니다.
- `Panel`은 완결형 화면 단위이고, `Section`은 그 내부를 나누는 표현 단위다.
- View(Panel root, Section, Fragment)는 Controller하고만 교신한다. Controller가 내려준 상태의 칸을 그대로 그리고, 계산하지 않는다.
- 반복이 검증되지 않은 뷰는 성급히 공용화하지 않는다.
- 공용화는 view보다 logic, state orchestration, data handling 쪽에서 먼저 검토한다.
- 외부 API, DB, 파일시스템, 저장소, 네트워크 접근은 시각 계층 밖에서 수행한다.
- 전역 디자인 SSOT는 플랫폼 문서가 지정하는 글로벌 디자인 파일 1개를 기준으로 한다.

## 6) 공통 개념 구조도
```text
Project
├─ core
├─ define
├─ design
├─ managers
├─ panels
│  ├─ Action                     # 모든 Panel의 Action이 함께 쓰는 상위 클래스와 자료형
│  └─ <Panel>
│     ├─ controller
│     │  ├─ <Panel>Controller
│     │  ├─ <Panel>UIState        # 상태를 기록하는 setter 묶음 (UIStateEdit)
│     │  ├─ <Panel>Types
│     │  ├─ <Panel>ActionMap      # 그 Panel의 Action 등록표
│     │  ├─ state
│     │  │  ├─ <Panel>State       # Panel의 상태: Section 상태의 조립과 Panel 자체의 칸
│     │  │  └─ <Section>State     # 기억할 것이 있는 Section마다 하나
│     │  └─ actions
│     │     └─ <영역>
│     │        └─ <동작><대상>Action  # 동사 하나에 하나 (예: CreateProjectAction)
│     └─ sections
```

- 위 구조도는 개념 구조도다.
- 실제 경로명과 파일명은 플랫폼 문서에서 정한다.
- 본 문서의 목적은 `무엇이 어떤 책임을 가지는가`를 고정하는 것이다.

## 7) 용어 정의
### 7-1) Panel
- 사용자가 하나의 독립된 화면 또는 독립된 화면 셸로 인식하는 최상위 시각 단위다.
- page, route, screen, top-level workspace, top-level editor surface 같은 단위가 Panel이 될 수 있다.
- 화면이 완전히 전환되거나, 독립 진입점으로 다뤄져야 할 때 새로운 Panel을 만든다.

### 7-2) Section
- Panel 내부의 시각 조각 단위다.
- header, sidebar, tab selector, list area, detail area, footer action area, preview area 같은 조각이 Section이 될 수 있다.
- Section은 재사용성보다 해당 Panel 안에서의 명확한 시각 책임을 우선한다.

### 7-3) Fragment
- 하나의 Section 안에서 상태에 따라 조건부로 배치되거나 교체되는 더 작은 시각 조각이다.
- Fragment는 독립 최상위 단위가 아니라 Section 구성 요소다.

### 7-4) Controller
- 하나의 Panel과 1:1로 대응하고, 그 Panel의 상태와 Action을 관장한다.
- 상태: 그 Panel의 상태를 보관하는 유일한 곳이다. 상태를 바꾸는 길을 setter 묶음(UIStateEdit)으로 내놓고, 상태를 계산 없이 그대로 View에 내려준다.
- Action: 등록표의 Action을 묶어 내놓고, 사용자 행동이 아닌 일은 Action을 불러 시작한다. Manager는 부르지 않는다.
- 기본 원칙은 `Panel당 Controller 1개`다.

### 7-5) Action
- Action은 화면이 하는 일 하나(동사)의 처리 흐름이다. Manager를 부르는 일, 판단하거나 조립해서 기록하는 일(설정 검사, 목록 만들기 등), 그 Panel의 상태를 바꾸는 것으로 끝나지 않는 화면 요청(확인 창의 답 기다리기, 여는 쪽에 답하기, 다른 Panel로 가기)이 그렇다.
- 입력 칸이나 스위치의 값처럼 들어온 값을 그대로 기록하는 일은 여러 칸을 바꾸더라도 Action이 아니다. Controller가 내놓은 UIStateEdit로 기록한다.
- 이름은 행동으로 짓는다 (`동작` + `대상`: `CreateProject`, `SaveNote`). Manager의 이름이나 Manager 함수 하나를 따라 짓지 않는다.
- Action은 Manager를 부른다. `core`의 외부 연동 구현은 직접 부르지 않고 Manager를 거친다.
- Panel root와 Section은 Controller가 등록표로 묶어 내놓은 Action만 부른다.

### 7-6) Manager
- Panel과 무관하게 성립하는 비시각 로직, 공용 상태, 기준 데이터를 관리하는 상위 계층이다.
- 인증, 세션, 워크스페이스 상태, 공통 데이터 orchestration, 공통 정책이 여기에 속할 수 있다.

### 7-7) Panel Layering
- 어떤 Panel이든 필요에 따라 다른 Panel 위에 더 높은 z-order로 렌더링될 수 있다.
- modal, drawer, popup, confirm, side sheet처럼 보이는 UI도 아키텍처 기준에서는 모두 Panel이다.

### 7-8) Types / define
- Types는 Panel 하나 또는 Manager 하나의 데이터 자료형(구조체, enum)을 모아 선언한 것이다. 그 Panel의 Controller 또는 그 Manager에 딸린다.
- define은 주인이 하나로 정해지지 않는 데이터 자료형과 고정된 정의를 모아 선언한 것이다. 주인은 그 자료형을 내놓는 Panel, Manager, `core`의 모듈, 플랫폼 문서의 App-Level 계층이다.
- 둘 다 선언만 담는다. 로직은 담지 않는다. 선언에 딸린 것으로 보는 범위는 플랫폼 문서를 따른다.
- Panel 상태의 모양은 Types가 아니라 State 파일에 둔다 (7-9).

### 7-9) State / UIStateEdit
- State는 Panel이 기억하는 것의 정의다. 입력과 선택, 화면에 보이는 일의 결과, 화면에 보일 값(버튼이 켜졌는지, 안내 문구, 보이는 목록), 떠 있는 다른 Panel, 지금 어느 화면인가가 여기에 든다. 기억할 것이 있는 Section마다 하나, 기억할 것이 있는 Panel에 하나 둔다.
- State에는 정의(모양과 처음 값)만 둔다. 실제 값은 Controller가 보관한다.
- UIStateEdit는 Controller가 내놓는 setter 묶음이다. 상태를 바꾸는 길은 이것뿐이다. setter는 받은 값을 기록하기만 한다 (11-2).

## 8) Panel 규칙
- 모든 사용자 화면은 `Panel` 단위로 조직한다.
- 모든 Panel은 최소한 `Panel Root`, `Controller`, `sections` 골격을 가진다.
- `Panel`은 화면 전체 조립 지점이다.
- `Panel`은 최종적으로 사용자에게 보이는 Section 조합을 결정한다.
- 새 route 또는 새 screen이 필요한 독립 진입점은 별도 Panel로 분리한다.
- 단일 화면이라도 내부 시각 구조가 있다면 Section으로 분해한다.
- Panel 없는 시각 구현을 직접 흩뿌리는 패턴을 금지한다.
- 어떤 Panel이든 필요에 따라 다른 Panel 위에 겹쳐서 배치될 수 있다.

## 9) Section 규칙
- 모든 Section은 Panel 내부에 속한다.
- Section은 기본적으로 시각 표현과 바인딩을 담당한다.
- Section은 Panel Controller가 내려주는 자기 상태를 받아 칸의 값을 그대로 그린다. 계산하지 않는다.
- 칸의 값으로 그릴지 말지, 어떤 모양을 그릴지 고르는 것(값이 있으면 보이기, 모드에 맞는 모양 고르기, 켜짐의 반대로 꺼짐 표시)은 그리는 일이다. 값을 비교하거나 조합해서 화면에 보일 새 값을 만드는 것, 사용자에게 보이는 글을 만드는 것, 목록을 거르거나 바꾸는 것은 계산이다. 이름표와 key에 줄의 키를 붙이는 것, class와 스타일 값을 적는 것, 처리 함수가 지금 값의 반대를 setter에 넘기는 것(켜고 끄기), 입력칸 같은 위젯 도구를 받은 값에 맞추는 것은 계산으로 보지 않는다. 계산이 필요한 값은 그 요소의 칸으로 두고 Action이 정해서 기록한다 (11-2).
- Section은 사용자 이벤트를 감지하고 Controller가 내놓은 것을 부른다. 들어온 값은 UIStateEdit의 setter로 기록하고, 일(동사)은 묶인 Action을 부른다. 처리 함수는 setter와 Action을 차례로 부르고, 앞 Action의 결과를 보고 이어 갈지 멈출지 정할 수 있다 (11-1).
- Section의 `onClick`, `onChange`, `onSelect`, `onClose` 같은 이벤트는 UIStateEdit의 setter나 묶인 Action에 연결한다. Section이 그 둘을 받는 방법은 플랫폼 문서를 따른다.
- Section은 독립적인 전역 정책, 외부 연동, 공용 비즈니스 규칙을 소유하지 않는다.
- Section은 상태를 갖지 않는다. 기억할 값은 모두 Panel의 상태에 두고 UIStateEdit로 기록한다.
- Section 내부에서 외부 호출을 하지 않고, 지금 상태를 보고 기록할지나 어느 칸을 바꿀지 정하지 않는다 (Action이 한다).
- Section은 해당 Panel 전용 구현을 기본값으로 한다.
- 다른 Panel에서도 반복 사용이 검증되기 전까지 Section을 공용 뷰로 승격하지 않는다.
- Section 이름은 화면 책임이 드러나게 작성한다.
- 예: `HeaderSection`, `SidebarSection`, `InspectorSection`, `FooterActionSection`

## 10) Fragment 규칙
- Fragment는 Section 내부에서만 사용되는 하위 시각 조각이다.
- 상태 전환에 따라 보이거나 사라지는 조각, 탭별 조각, 조건부 경고 영역, 부분 요약 뷰가 Fragment가 될 수 있다.
- Fragment는 Panel 기준 맥락을 잃지 않도록 관련 Section 주변에 둔다.
- Fragment를 별도 공용 시스템처럼 다루지 않는다.

## 11) Controller 규칙
- Panel당 메인 Controller는 하나만 둔다. Section 단위 하위 Controller는 두지 않는다.
- Controller는 그 Panel의 상태와 Action을 관장한다.
- 상태: Panel의 상태를 보관하는 유일한 곳이다. 상태를 바꾸는 길은 하나이고, Controller는 그 길을 UIStateEdit로 감싸 내놓는다 (11-2).
- Action: 등록표의 Action을 묶어 Panel root와 Section에 내놓는다. 사용자 행동이 아닌 일은 Controller가 그 Action을 불러 시작한다. 화면이 열리거나 닫힐 때의 일, 기다림이 끼는 일(입력이 멈춘 뒤 확인하기 등), 이 Panel이 연 다른 Panel이 공개 함수로 요청한 일, Manager가 보낸 이벤트를 받은 일(플랫폼 문서)이 그렇다. Controller가 값을 바꾼 뒤(타이머 등) 이어서 부르는 화면에 보일 값의 Action도 Controller가 부른다.
- View가 받는 것은 Controller가 내려주는 상태와 고정 글자, Controller가 내놓은 UIStateEdit와 묶인 Action이다. 기억할 것이 없는 Panel에서는 받은 입력이 상태 자리에 온다. Controller는 상태를 계산 없이 그대로 내려준다. 이 Panel이 연 다른 Panel에 넘길 공개 함수도 Controller가 만들어 내놓는다.
- Controller는 Manager를 부르지 않고, 화면에 보일 값을 계산하지 않는다. Manager를 부르는 것과 화면에 보일 값을 계산해서 기록하는 것은 Action이다 (11-2).
- 값을 바꾼 것이 뒤따르는 일을 일으키면, 값을 바꾼 곳이 이어서 그 일의 Action을 부른다. 화면에 보일 값을 다시 정하는 Action도 그렇다. Controller가 값을 지켜보다가 시작하는 것은 기다림이 끼는 일뿐이다 (값이 바뀔 때마다 기다림을 다시 시작한다).
- 잠깐 보인 뒤 닫는 표시의 타이머처럼 Manager가 필요 없는 화면의 일은 Controller가 UIStateEdit로 직접 기록하고, 그 값으로 정해지는 칸이 있으면 이어서 그 칸을 정하는 Action을 부른다.
- 일의 흐름은 Action에 두고, 그 Panel의 Action이 함께 쓰는 계산(화면에 보일 값, 늦게 온 결과를 가르는 값 등)과 도우미는 책임 이름의 보조 파일에 둔다. 보조 파일은 계산한 값을 돌려줄 뿐 기록하지 않는다.
- Controller끼리 같은 로직(계산, 검증, 외부 호출 절차)을 각자 갖지 않는다. 여기서 Controller는 그 Panel의 Action과 UIStateEdit를 포함한다.
- 서로 다른 Panel 사이에 겹친 로직에서 뷰와 분리할 수 있는 부분은 한곳으로 옮겨 함께 쓴다. 앱의 정책, 검증, 계산이면 규칙형 Manager로, 그 밖의 Manager 유형에 해당하면 그 유형의 Manager로 옮긴다. 외부 호출 절차는 외부 연동형 Manager로 옮기고, 호출의 구현은 `core`의 외부 연동 구현에 둔다.
- 서로 다른 Panel 사이에 겹친 로직에서 뷰와 분리할 수 없는 부분은 각 Panel에 둔다. 이 경우는 겹친 로직으로 보지 않는다.
- 한 Panel의 Action 사이에 겹친 단계가 그것만으로 뜻이 있는 일(실행 시작 등)이면 Action 하나로 만들고, 부르는 곳이 앞뒤 Action과 차례로 부른다 (11-1). 상태나 입력값만 보고 하는 계산이면 그 Panel의 보조 파일에, 다른 Panel이나 명령에서도 쓸 절차면 Manager에 둔다.
- setter를 한 번 부르는 줄, Manager를 한 번 부르는 줄, Action을 부르는 줄처럼 모양만 닮은 것은 겹친 로직으로 보지 않는다.

### 11-1) Action 규칙
- Action 하나는 동사 하나다 (7-5). 입구는 `Run` 하나이고, 그 안에서 단계 함수를 조합한다. 어떤 Manager를 어떤 순서로 부를지는 Action이 정한다.
- Manager 함수 하나마다 Action을 하나씩 만들지 않는다. Action을 Manager 이름으로 묶지 않는다.
- 입력은 타입이 있는 객체 하나다. 여러 값을 글자로 이어 붙여 넘기지 않는다.
- Action은 공용 상위 클래스를 상속한다. 상위 클래스와 그 자리는 플랫폼 문서를 따른다.
- Action은 상태를 가지지 않는다. Action이 받는 Context로 상태를 읽고, UIStateEdit로 기록하고, 화면에 요청한다(확인 창 띄우기 등).
- 결과는 UIStateEdit로 기록하거나, `Success(값)`으로 돌려주거나, 둘 다 한다.
- Action은 다른 Action을 부르지 않는다. 한 일에 Action이 여럿 필요하면 부르는 곳(Section의 처리 함수, root, Controller)이 앞 Action이 끝난 뒤에 다음 Action을 부른다. 끝나기를 기다리는 법은 플랫폼 문서를 따른다.
- 부르는 곳은 앞 Action의 결과(Success와 그 값, Fail)만 보고 이어 갈지 멈출지 정한다. 상태를 읽고 판단하는 일은 Action이 하고, 그 판단을 결과로 돌려준다.
- 중간에 사용자에게 묻는 흐름(확인 창)은 Action을 나누지 않는다. 그 Action이 Context의 화면 요청으로 묻고 답을 기다린다.
- 결과는 Success와 Fail 둘 가운데 하나다. 실패는 밖으로 던지지 않고 Fail로 돌려준다. Run이 던진 것은 상위 클래스의 공통 입구가 Fail로 바꾼다.
  - Success: 하려던 일을 했다. 사용자가 하지 않기로 고른 것(확인 창의 취소)과 할 일이 없던 것(같은 일을 이미 하고 있거나 이미 된 일)도 Success다. 버튼이 꺼진 까닭이 할 일이 없어서라면 단축키로 눌려도 Success다.
  - Fail: 하려던 일을 못 했다. 오류나 막힘 때문이든, 입력이나 조건이 맞지 않아서든(꺼진 버튼이 단축키로 눌렸을 때 등) Fail이다. 그 까닭을 담는다. 그 화면에서만 생기는 까닭은 필요할 때 그 Panel의 Types에 적는다.
  - 실패를 화면에 알리는 것은 그 Action이 UIStateEdit로 기록해서 한다. Fail을 받은 쪽은 그 흐름을 이어 가지 않고, 같은 실패를 다시 알리지 않는다. 화면을 채울 대신 값(빈 목록 등)이 필요하면 받은 쪽이 정한다.
- 들어온 값을 그대로 기록하는 일(값 바꾸기, 켜고 끄기)은 Action으로 만들지 않고 UIStateEdit로 기록한다. 판단하거나 조립해서 기록하는 일(화면에 보일 값 정하기 등)은 Manager를 부르지 않아도 Action이다. 그 Panel의 상태를 바꾸는 것으로 끝나지 않는 화면 요청(확인 창의 답 기다리기, 여는 쪽에 답하거나 닫아 달라고 하기, 다른 Panel로 가기)도 Action이다.
- Action 파일은 동사 하나에 하나이고, 모두 그 화면의 기능 영역 폴더(`actions/<영역>/`)에 둔다. Action이 하나뿐인 Panel도 폴더에 넣는다. 폴더 이름은 그 화면의 기능 영역으로 짓고, Manager 이름으로 짓지 않는다.
- 등록표에는 그 Panel의 Action을 모두 모은다. 등록표는 그 화면이 하는 일(동사)의 목차다. 영역 폴더마다 한 묶음으로 모아 적고, 묶음 앞에 폴더 이름을 단다.
- Action이 View를 직접 갱신하지 않는다. View 갱신은 Controller가 보관하는 상태가 UIStateEdit로 바뀌는 것을 통해서만 일어난다.
- 로직의 자리는 이 순서로 고른다. 이 화면이 하는 일의 흐름, 기록하기 전의 판단(함께 바뀌어야 하는 칸 맞추기, 늦게 온 결과 버리기), 화면에 보일 값의 계산은 Action, 다른 Panel이나 명령에서도 쓸 절차는 Manager다. UIStateEdit에는 로직을 두지 않는다. 외부 연동형 Manager는 14절대로 둔다. 여러 호출의 순서를 Manager(지휘형 등)로 올리는 것은 여러 곳이 같은 순서를 쓸 때다.

### 11-2) State / UIStateEdit 규칙
- 상태의 정의는 State 파일에 둔다. 기억할 것이 있는 Section마다 하나(`<Section>State`), 기억할 것이 있는 Panel에 하나(`<Panel>State`)다. 자리와 파일 이름은 플랫폼 문서를 따른다.
- State 파일에는 정의(모양과 처음 값)만 둔다. 함수(바꾸는 규칙)는 두지 않는다.
- Section State의 칸은 그 Section의 UI 요소 단위로 묶고, 묶음 이름은 그 요소의 이름표로 한다. 이름표는 플랫폼 문서를 따르고, 이름표가 없는 플랫폼에서는 그 요소를 가리키는 이름으로 짓는다. 값이 바뀌는 요소만 칸을 갖는다. 한 값을 여러 요소가 함께 바꾸거나 함께 따르면(켜기 버튼과 끄기 버튼, 실행 단계마다 바뀌는 버튼 줄 등) 그 값을 가리키는 이름으로 묶음 하나를 둔다. 목록의 줄마다 있는 요소처럼 같은 꼴이 반복되는 요소는 묶음 하나로 두고, 줄의 키를 뺀 이름으로 짓는다.
- 화면에 보이는 것은 Action의 결과까지 그것을 보여 주는 Section의 State에 둔다. 여러 곳이 쓰는 바탕 값(입력, Action의 결과)도 그것을 보여 주는 한 Section의 State에만 두고, 다른 Section의 State에 다시 두지 않는다. 다른 칸의 값을 그대로 보여 주는 요소는 그 요소의 칸을 따로 두고 Action이 기록한다.
- Panel State는 Section State를 모으고, 어느 Section의 것도 아닌 Panel 자체의 칸을 둔다. 지금 어느 화면인가, 떠 있는 다른 Panel, 화면이 열릴 때 받아 여러 Section의 칸을 정하는 데 쓰는 바탕 데이터(목록 등)가 그렇다. 어느 Section의 요소가 보여 주는 값이면 다른 칸을 정하는 Action이 읽더라도 그 Section의 State에 둔다.
- 화면에 보일 값 가운데 계산해서 정하는 것(버튼이 켜졌는지, 안내 문구, 보이는 목록)도 그 값을 보여 주는 요소의 칸으로 State에 둔다. 계산은 Action이 하고 결과를 그 칸에 기록한다. 그 값의 바탕이 되는 값을 바꾼 곳이 이어서 그 Action을 부른다. Action이 하는 도중에 바뀐 값으로 화면이 바뀌어야 하면(지우는 중 표시 등) 그 Action이 보조 파일의 같은 계산으로 그 칸도 setter로 함께 기록한다 (Action은 다른 Action을 부르지 않는다).
- 상태를 바꾸는 길은 Controller가 내놓는 UIStateEdit(setter 묶음) 하나다. setter는 그것이 기록하는 칸이 있는 곳 아래에 둔다. Panel 자체의 칸이면 `Panel` 아래에, Section의 칸이면 그 Section 이름 아래에 둔다. setter 이름은 `Set`으로 시작한다. UIStateEdit의 자리는 플랫폼 문서를 따른다.
- Section, Panel root, Action, Controller(타이머 등)가 모두 UIStateEdit로 기록한다. 누가 어느 setter를 부를지는 제한하지 않는다.
- setter는 받은 값을 그 칸에 그대로 기록하기만 한다. 목록이나 키로 나뉜 칸이면 받은 항목 하나를 더하거나, 받은 키의 항목을 빼거나 바꾼다. 조건을 두지 않는다.
- 판단(늦게 온 결과 버리기, 함께 바뀌어야 하는 칸 맞추기, 실행이 어떻게 끝났는지 등), 화면에 보일 값의 계산, 글 만들기, 기록할 값 만들기(목록에 붙일 줄의 Key 매기기, 줄 수 자르기 등)는 Action이 해서 setter에 넘긴다.
- 여러 칸이 함께 바뀌어야 하면(다른 Section의 칸 포함) 부르는 곳이 그 칸들의 setter를 차례로 부른다. 지금 상태를 보고 어느 칸을 바꿀지 정해야 하면 Action이 한다.
- 늦게 온 결과(기다린 답, Manager가 보낸 이벤트)는 기록하는 Action이 지금 상태를 다시 읽어 지금 것인지 가르고, 아니면 기록하지 않는다.

### 11-3) 기본 이벤트 흐름
```text
User Action
-> Section event
-> 들어온 값: UIStateEdit의 setter      (Controller가 내놓은 것)
   일(동사): Action                     (Controller가 묶어 내놓은 것)
             -> Manager                 (Action이 정한 순서로)
             -> UIStateEdit로 기록하거나 결과를 돌려준다
-> 화면에 보일 값을 정하는 Action        (값을 바꾼 곳이 이어서 부른다)
-> Controller가 보관하는 상태가 바뀐다
-> Section re-render                    (자기 상태의 칸을 그대로 그린다)
```
- 사용자 행동이 아닌 일(11절)은 `Controller -> Action`으로 시작하고, 그 뒤는 같다.

## 12) Tab 규칙
- Tab은 새로운 Panel이 아니라 기본적으로 Panel 내부 상태 전환이다.
- 탭 전환 상태는 Panel Controller가 가진다.
- 탭 구조는 일반적으로 아래 3개 묶음으로 해석한다.

```text
<tab group>/
├─ TabSelectorSection/
├─ TabViewportSection/
└─ tab_fragments/
   ├─ <TabA>Section
   ├─ <TabB>Section
   └─ ...
```

- `TabSelectorSection`은 탭 버튼과 선택 UI를 담당한다.
- `TabViewportSection`은 현재 활성 탭의 내용을 배치하는 표시 영역이다.
- `tab_fragments/`는 탭 상태에 따라 `TabViewportSection` 안에 배치되는 Section 조각 묶음이다.
- 탭 관련 구조는 필요한 경우 그룹 폴더로 묶어 locality를 유지한다.
- 탭 안에 탭이 있을 수 있으며, 이 경우 같은 패턴을 중첩 적용할 수 있다.
- 중첩 탭이 있더라도 상위 Panel Controller가 최종 오케스트레이션 책임을 가진다.

## 13) Panel Z-Order 규칙
- 어떤 Panel이든 필요에 따라 다른 Panel 위에 더 높은 z-order로 렌더링될 수 있다.
- 화면 위에 덧씌워 보이는 UI라도 Panel 규칙을 그대로 따른다.
- 구체적인 조립과 표시 방식은 플랫폼 문서에서 정한다.
- 일반적인 웹/모바일 앱에서는 동시에 활성화되는 Panel 중첩을 최소화하는 편을 권장한다.
- 많은 경우 메인 Panel 위에 보조 Panel 1개 정도로도 충분하다.
- 더 복잡한 중첩이 필요할 경우에는 플랫폼 문서와 프로젝트 문서에서 별도 기준을 정한다.

## 14) Manager 규칙
- Manager는 처음부터 과잉 설계로 만들지 않는다.
- Manager는 아래 유형 가운데 하나에 해당할 때만 만든다. Panel이 하나뿐이어도 만들 수 있다.
- 기준 데이터형: 파일로 둔 기준 데이터를 읽어 들고 있으면서 조회하게 해 준다.
- 보관형: 화면보다 오래 남아야 하는 상태를 보관한다.
- 외부 연동형: `core`의 외부 연동 구현을 부른다. Action이 외부 연동을 쓰는 길이며, 외부 호출이 하나뿐이어도 만든다. 호출을 둘 이상 묶거나 그 순서를 세우는 일도 맡는다.
- 규칙형: 어디서 물어도 같은 답이 나와야 하는 정책, 검증, 계산을 맡는다.
- 지휘형: 다른 Manager들의 순서를 지휘한다.
- 헬퍼형: 앱의 내용과 무관하게 여러 곳이 쓰는 도우미 기능을 맡는다. 역할별로 Manager를 나눈다.
- 명령형: 밖에서 온 명령을 받아 그 일을 맡은 Manager에게 시킨다. 밖에서 명령으로 앱을 부르는 길이 시작 코드에 들어 있는 플랫폼에만 있다. 그 길이 있는지와 만드는 법은 플랫폼 문서를 따른다.
- 한 Panel만 쓰는 도우미는 그 Panel 안에 둔다. 여러 곳이 쓰는 도우미는 헬퍼형 Manager로 만든다. 외부 호출 하나를 감싼 것은 도우미로 보지 않는다. 구현은 `core`의 외부 연동 구현에 두고, Action이 쓰려면 외부 연동형 Manager가 부른다. 그 밖에 어느 유형에도 해당하지 않으면 Manager로 만들지 않는다.
- 유형에 해당한다고 해서 반드시 Manager로 만들어야 하는 것은 아니다. 반드시 Manager로 만드는 경우는 넷이다. Controller 규칙이 Manager로 옮기라고 한 경우, 여러 곳이 쓰는 도우미인 경우, Action이 `core`의 외부 연동 구현을 써야 하는 경우, 플랫폼 문서가 Manager로 만들라고 정한 경우다.
- Manager가 맡는 것은 시각 구조와 무관해야 한다.
- 뷰는 Panel root, Section, Fragment가 그리는 시각 표현이다.
- 화면에 표시하기 위한 로직이라도 개념적으로 뷰와 분리할 수 있으면 Manager로 올릴 수 있는 후보로 본다.
- 공용 뷰보다 공용 로직을 먼저 승격한다.
- Manager는 전역 쓰레기통이 되어서는 안 된다.
- Manager는 자기 유형을 코드에 적는다. 적는 방식은 플랫폼 문서를 따른다.
- Manager는 클래스마다 인스턴스 하나만 둔다. 얻는 방식은 플랫폼 문서를 따른다.
- 인스턴스는 실행 환경마다 따로 생긴다. 프로세스가 다르거나 브라우저에서 따로 열린 화면이면 서로 다른 인스턴스이고, 한쪽의 Manager가 가진 상태는 다른 쪽에서 보이지 않는다.
- 로직을 어느 Manager나 `core`에 넣었는지와 어떤 Manager를 왜 만들었는지는 작업을 마칠 때 사용자에게 항상 보고한다. 보고하려고 작업을 멈추지 않는다.
- 기준 데이터형 Manager는 데이터 Manager라고 부른다. 읽기와 조회만 하며, 조회에 필요한 가공 결과를 함께 들고 있을 수 있다.
- 데이터 Manager는 Action과 다른 Manager가 필요할 때 불러 쓴다. View와 Controller는 직접 부르지 않는다. Panel 밖에서 부를 수 있는 쪽은 플랫폼 문서를 따른다.
- 데이터 Manager는 데이터의 모양에 따라 둘로 나눈다. 행과 열로 된 표를 맡는 것과, 키 하나에 값의 묶음이 붙는 데이터를 맡는 것이다. 바탕 클래스와 파일의 자리는 플랫폼 문서를 따른다.

## 15) core / design / panels / define 경계
### 15-1) `core`
- 전역 설정, 외부 연동 구현, 시작 코드가 넣어 둔 공통 코드를 둔다.
- `core`의 역할은 문서와 시작 코드가 정한다. 그 역할에 없는 기능은 `core`에 더하지 않고, Manager 규칙에 따라 Manager로 만든다.
- 특정 Panel 전용 시각 로직을 `core`에 넣지 않는다.
- `core`는 Manager와 Panel을 참조하지 않는다.
- Action은 `core`의 외부 연동 구현을 직접 부르지 않고 Manager를 거친다. Controller는 Manager도 `core`의 외부 연동 구현도 부르지 않는다. Panel 밖에서 `core`를 부를 수 있는 쪽은 플랫폼 문서를 따른다.
- `core`에 로직을 넣었으면 Manager 규칙에 따라 보고한다.

### 15-2) `design`
- 전역 색상, 간격, 반경, 타이포, 그림자, 모션, 공통 스타일 기준의 SSOT를 둔다.
- 실제 Panel 조립 코드와 Panel 전용 시각 조합은 `design`에 두지 않는다.
- Panel 전용 시각 구현은 각 Panel 내부 Section에 둔다.

### 15-3) `panels`
- 사용자와 만나는 화면 구현의 주 경계다.
- 실질적인 Panel 구현은 여기에서 이루어진다.

### 15-4) `define`
- 주인이 하나로 정해지지 않는 데이터 자료형(구조체, enum)과 고정된 정의를 둔다.
- 선언만 둔다. 로직은 두지 않는다. 선언에 딸린 것으로 보는 범위는 플랫폼 문서를 따른다.
- 주인이 있는 자료형은 주인 옆에 둔다. Manager가 내놓는 자료형, `core`의 모듈과 App-Level 계층이 내놓는 자료형, Panel이 밖에 내놓는 입력과 결과의 자료형이 그렇다. 부르는 쪽이 가져다 써도 `define`으로 옮기지 않는다.
- 한 Panel 안에서만 쓰는 자료형은 `define`에 두지 않고 그 Panel 안에 둔다.
- 주제별로 파일을 나눈다. 한 파일에 모두 모으지 않는다.
- `define`은 다른 계층을 참조하지 않는다. 어느 계층이든 `define`을 참조할 수 있다.
- 바꿀 수 있는 설정 값, 정책 값, 사용자에게 보이는 문자열은 `define`에 두지 않는다.

## 16) 기획 및 디자인 운영 기준
- 기획의 시작점은 `어떤 Panel이 필요한가`를 정의하는 것이다.
- 화면을 설계할 때는 먼저 Panel을 확정하고, 그 다음 Section으로 분해한다.
- 디자인 시안은 Panel 단위로 만들고, Section 단위로 잘라 구현에 연결한다.
- 공용 시안을 먼저 만들고 억지로 끼워 맞추기보다, Panel 전용 시안을 우선 수용한다.
- 기획, 디자인, 구현 문서에서 같은 화면을 같은 Panel 이름으로 부른다.
- 탭, 모달, 사이드 패널, sticky action area 같은 시각 위치도 Panel 기준 좌표로 설명한다.

## 17) 기본 작업 순서
1. Panel을 정의한다.
2. Panel 내부 Section을 분해한다.
3. 필요한 Fragment를 식별한다.
4. Section마다 기억할 것(State)과 표시 조건을 정리한다.
5. 값 바꾸기는 UIStateEdit의 setter로 정하고, 일(동사)마다 Action을 정해 영역 폴더와 등록표에 모은다. Controller를 작성해 상태를 보관하고, UIStateEdit와 묶인 Action을 Section에 내놓는다.
6. 필요 시 Action이 Manager를 부른다.
7. 필요 시 추가 Panel 흐름을 연결한다.
8. Panel 단위로 QA와 리뷰를 수행한다.

## 18) QA 및 리뷰 기준
- 리뷰와 QA의 기본 단위는 Panel이다.
- 검수 기준은 `폴더가 맞는가`보다 `화면이 의도한 상태 변화를 정확히 표현하는가`에 둔다.
- 탭 전환, 추가 Panel open/close, Section 조건부 노출, disabled 상태, 예외 상태를 Panel 기준으로 점검한다.
- 사용자가 실제로 보는 화면 변화와 Controller가 보관하는 상태가 서로 일치해야 한다.
- 디버깅도 Panel 기준 진입점을 우선 찾는다.

## 19) 금지 규칙
- Section마다 별도 Controller를 두는 패턴
- Controller가 Manager를 부르는 패턴
- 들어온 값을 그대로 기록하는 일(값 바꾸기, 켜고 끄기)을 Action으로 만드는 패턴
- View(Panel root, Section, Fragment)나 Controller, setter가 화면에 보일 값을 계산하는 패턴
- setter 안에 조건(늦게 온 결과 버리기, 함께 바뀌어야 하는 칸 맞추기 등)을 두는 패턴
- Section이 상태를 갖는 패턴
- State 파일에 함수(바꾸는 규칙)를 두는 패턴
- Manager 함수 하나마다 Action을 하나씩 만들거나, Action을 Manager 이름으로 묶는 패턴
- 뷰와 분리할 수 있는 같은 로직을 여러 Controller(그 Panel의 Action 포함)가 각자 갖는 패턴
- 시각 조각을 너무 이르게 공용화하는 패턴
- 외부 API 또는 저장소 접근을 Section 내부에 두는 패턴
- 화면 구조와 무관한 전역 로직을 Panel 내부 시각 코드에 섞는 패턴
- 독립 진입점이 필요한 화면을 임시 상위 Panel 상태로만 방치하는 패턴
- 반대로 Panel 내부 상태 전환으로 충분한 것을 성급히 새 Panel로 승격하는 패턴

## 20) 플랫폼 문서와의 관계
- 플랫폼 문서는 본 문서의 `Panel`, `Section`, `Controller`, `State`, `UIStateEdit`, `Action`, `Manager`, `Panel Layering` 개념을 실제 경로와 파일 규칙으로 매핑한다.
- 플랫폼 문서는 본 문서의 개념을 다시 정의하지 않는다.
- 플랫폼 문서는 Panel을 실제로 어디서 조립하고, 어떤 방식으로 더 높은 z-order로 렌더링하는지 설명한다.
- 프로젝트 문서는 플랫폼 문서를 바탕으로 실제 프로젝트 구조를 최종 확정한다.

## 21) 프로젝트 밖의 것이 바뀌었을 때
- 이 프로젝트는 만들 때 종속 라이브러리의 최신 판을 받았고, 그 뒤에도 판은 바뀐다. 시작 코드는 그보다 앞선 판에 맞춰 쓰였을 수 있다.
- 아래처럼 이 프로젝트 밖의 것이 바뀌어 시작 코드나 설정 파일이 맞지 않게 되면(빌드, 실행, 설치본 만들기가 깨지는 등), 사용자에게 묻지 않고 바뀐 판에 맞춰 고친다. 프로젝트의 패키지 판을 스스로 내리거나 고정해서 피하지 않는다.
  - 종속 라이브러리의 업데이트: 프로젝트가 받아 쓰는 패키지(`package.json`, `pubspec.yaml`)가 새 판에서 동작이나 API를 바꾼 경우. 예: Electron의 새 판이 sandbox인 preload에서 쓸 수 있는 모듈을 줄였다. Supabase 라이브러리가 로그인하지 않은 상태의 사용자 조회를 오류로 돌려주게 바뀌었다.
  - 외부 라이브러리와 도구의 변경: 패키지 파일 밖에서 설치, 빌드, 배포에 쓰는 SDK와 도구가 바뀐 경우. 예: Node.js나 Flutter SDK의 새 판이 시작 코드의 설정이나 API를 받아들이지 않는다.
- 이 절이 정하는 것은 프로젝트 파일을 고치는 일이다. 도구 설치나 약관 동의처럼 다른 문서가 사용자에게 묻게 한 일은 그 문서대로 한다.
- 고치는 곳은 바뀐 라이브러리나 도구를 부르거나 설정하는 자리(설정 파일, 진입점, `core`, 시작 코드가 넣어 둔 파일 등)로 한정한다. 다른 문서가 시작 코드대로 두라고 한 파일도 이 경우에는 고친다.
- 고친 코드도 이 문서와 플랫폼 문서의 구조 규칙을 지킨다. 바뀐 판에 맞추는 데 필요한 만큼만 고치고, 기능이나 새 일은 더하지 않는다.
- 업데이트에 맞춰 고쳤으면 공용 코어 문서 21절에 따라 고쳤다는 것과, 어느 라이브러리나 도구의 무엇이 바뀌어 어느 파일을 어떻게 바꿨는지를 작업을 마칠 때 사용자에게 보고한다. 보고하려고 작업을 멈추지 않는다.
