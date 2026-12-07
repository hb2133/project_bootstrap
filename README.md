# Project Bootstrap

새 프로젝트를 만들어 주는 데스크톱 도구입니다 (Electron).
프레임워크의 생성 도구를 대신 돌려 주고, 그 위에 에이전트가 따를 규칙 문서와 그 규칙대로 짠 시작 코드를 넣어 줍니다.
만들어진 프로젝트는 처음부터 `AGENTS.md`, 규칙 문서, 작업 문서 틀, Panel · Section · Controller · Manager 구조의 시작 코드를 갖고 있습니다.

화면으로도 쓰고, 터미널이나 에이전트가 명령으로도 씁니다.

## 만들 수 있는 것

| 타입 | Id | 넣을 수 있는 추가 기능 |
| --- | --- | --- |
| 웹 앱 (Next.js) | `nodejs-front` | `supabase`, `cloudflare-workers` |
| 브라우저 확장 (WXT · React) | `wxt-browser-extension` | `supabase` |
| 데스크톱 앱 (Electron) | `electron-desktop` | `supabase` |
| 데스크톱 앱 (Flutter) | `flutter-desktop` | 없음 |
| 모바일 앱 (Flutter) | `flutter-mobile` | 없음 |

지금의 목록은 도구가 알려 줍니다 (`call Project.Types`).

## 받아서 묶기

저장소에는 소스만 있습니다. 실행할 수 있는 도구는 받은 뒤에 묶어서 만듭니다.

필요한 것

- Node.js LTS (`node`, `npm`)
- Git

순서

```bash
git clone <이 저장소의 주소>
cd project-bootstrap
npm ci
npm run package
```

- `npm ci`는 잠금 파일에 적힌 그대로 설치합니다. `npm install`이 아니라 이것을 씁니다.
- `npm run package`는 처음 돌릴 때 Electron의 실행 파일을 내려받습니다. 네트워크가 필요합니다.
- 결과는 `out/project-bootstrap-win32-x64/`에 생깁니다. 이 폴더는 통째로 두고 씁니다. 실행 파일만 따로 옮기면 동작하지 않습니다.
- `out`은 Git에 올라가지 않습니다. 소스나 `templates`를 고친 뒤에는 다시 묶어야 묶은 도구에 반영됩니다.

묶인 것을 확인하는 법

```powershell
out\project-bootstrap-win32-x64\resources\bin\project-bootstrap.cmd call Project.Types
```

`{"Ok":true,...}`로 시작하는 JSON 한 줄이 나오면 됩니다.

## 쓰기

### 화면으로

`out\project-bootstrap-win32-x64\project-bootstrap.exe`를 실행합니다. 타입과 이름, 만들 위치를 고르고 만들기를 누릅니다.

### 명령으로 (터미널, 에이전트)

`out\project-bootstrap-win32-x64\resources\bin\project-bootstrap.cmd`를 씁니다.
터미널은 `project-bootstrap.exe`가 끝나기를 기다리지 않으므로 명령은 이 `.cmd`로 실행합니다.

- 명령은 `call` 뒤에 적습니다. 인자는 `--이름=값` 꼴로 적습니다.
- 답은 표준 출력에 JSON 한 줄로 나옵니다: `Ok`, 그리고 `Result` 또는 `Error`.
- JSON은 ASCII만으로 적힙니다. 한글 같은 글자는 `\uXXXX`로 나오고, JSON으로 읽으면 원래 글자가 됩니다. 터미널의 코드 페이지와 상관없이 깨지지 않습니다.
- 오래 걸리는 명령의 진행 상황은 표준 오류로 한 줄씩 나옵니다.
- 종료 코드는 성공 0, 실패 1, 쓰는 법이 틀리면 2입니다.

어떤 명령이 있고 무엇을 받는지

```powershell
project-bootstrap.cmd call --list
```

| 명령 | 하는 일 |
| --- | --- |
| `Project.Types` | 타입과 그 타입에 쓸 수 있는 추가 기능의 목록 |
| `Tool.Check` | 그 타입을 만드는 데 필요한 도구가 준비됐는지 본다 |
| `Tool.Install` | 필요한데 없는 도구를 설치한다 |
| `Tool.Status` | 도구마다 이 PC에서의 지금 모습(상태, 버전, 위치, 이 앱이 설치했는지)을 본다 |
| `Tool.Reset` | 이 앱이 설치해 둔 도구 하나를 지운다 (`--Tool=node`, `git`, `flutter`) |
| `Project.Preview` | 만들지 않고 과정만 본다. 도구는 확인하지 않는다 |
| `Project.Create` | 프로젝트를 만든다 |
| `Screen.Read`, `Screen.Fill`, `Screen.Click` | 떠 있는 화면을 읽고 조작한다 |

프로젝트 하나를 만드는 순서

```powershell
project-bootstrap.cmd call Tool.Check --ProjectType=nodejs-front --Addons=cloudflare-workers
project-bootstrap.cmd call Project.Preview --ProjectType=nodejs-front --Name=my-app --Path=D:\Project --Addons=cloudflare-workers
project-bootstrap.cmd call Project.Create --ProjectType=nodejs-front --Name=my-app --Path=D:\Project --Addons=cloudflare-workers
```

- `--Path`는 절대 경로로 적습니다. 그 아래에 `--Name`의 폴더가 만들어집니다.
- `Project.Create`는 프레임워크의 생성 도구와 패키지 설치를 실제로 돌립니다. 몇 분 걸리고 네트워크가 필요합니다.
- 끝나면 Git 저장소와 첫 커밋을 만들고, 만든 직후의 검증(타입마다 lint, 타입 검사 등)까지 돌립니다.
- 답의 `Result.ProjectRoot`가 만들어진 폴더입니다. 그 폴더의 `AGENTS.md`부터 읽고 작업합니다.

### 에이전트가 쓸 때 지킬 것

- `Tool.Install`은 이 PC에 프로그램을 설치합니다 (Node.js, Git, Flutter 가운데 그 타입에 필요한 것).
  공식 배포처의 파일을 받아 `%USERPROFILE%\develop` 아래에 풀고 사용자 PATH에 등록합니다. 관리자 권한은 필요 없습니다.
  `Tool.Check`로 무엇이 없는지 먼저 보고, 설치는 사용자에게 확인한 뒤에 합니다.
- `Tool.Reset`은 이 앱이 설치해 둔 도구를 이 PC에서 지웁니다 (그 폴더와 사용자 PATH 항목). 지우기 전에 사용자에게 무엇을 지울지 알리고 확인을 받습니다.
- 이름과 만들 위치는 사용자에게 받은 값을 씁니다.
- 만든 뒤의 작업 방식은 이 저장소가 아니라 만들어진 프로젝트의 문서가 기준입니다.

## 만들어진 프로젝트에 들어 있는 것

- `AGENTS.md`: 에이전트가 가장 먼저 읽는 파일. 읽을 문서의 순서와 고른 추가 기능의 규칙.
- `AgentWorks/docs/`: 구조 규칙, 플랫폼 문서, 추가 기능 안내서.
- `AgentWorks/WorkDocs/`: 작업 단위 문서의 틀과 만드는 순서.
- `AgentWorks/planning/`: 구현 전 기획 문서의 틀.
- 시작 코드: 타입마다 Panel · Section · Controller · Manager의 자리가 잡힌 최소한의 앱.

## 이 도구를 고칠 때

- `AGENTS.md`부터 읽습니다. 거기서 `AgentWorks/INDEX.md`로 이어집니다.
- 도구의 구조는 `AgentWorks/docs/architecture/ENGINE_BRIDGE_V1.md`에 있습니다.
- 새 프로젝트로 나가는 문서와 시작 코드는 `templates/`에 있습니다.

고친 뒤에 돌리는 것

```bash
npm run typecheck
npm run lint
npm run test:engine
```

개발 실행은 `npm start`입니다.

도구의 설치와 지우기, 도구 상태 창, 패키징을 고쳤으면 깨끗한 Windows Sandbox에서 make 설치본으로도 돌립니다 (15분쯤, `qa/sandbox/README.md`).

```bash
npm run qa:sandbox
```

## 변경 사항

<details>
<summary>2026-10-25 · 생성 경고, 업데이트 대응 규칙(21절), Sandbox 검사와 생성 단계 (develop)</summary>

### 생성 경고

- **원인:** 라이브러리와 생성 도구는 늘 최신을 받으므로, 프레임워크가 만든 파일의 모양이 자주 바뀝니다. 그때마다 생성이 멈춰 프로젝트를 만들 수 없었습니다.
- **변경:** 생성기가 프레임워크 파일을 고치지 못하면 그 일만 건너뛰고, 하려던 일과 까닭을 경고로 남깁니다. 만든 뒤 검증이 통과하지 않은 것도 경고입니다. 생성은 성공으로 끝납니다.
- 경고가 있으면 만든 프로젝트에 `AgentWorks/GENERATION_WARNINGS.md`가 생깁니다. 그 프로젝트의 `AGENTS.md`가 이 파일을 가장 먼저 읽게 합니다. 처리한 항목은 목록에서 지우고, 다 처리되면 파일을 지웁니다.
- 화면은 "끝내지 못한 일 N건"을 보여 주고, 명령(`call Project.Create`)의 답에는 `Warnings`와 `WarningsFile`이 들어갑니다.
- 지금처럼 멈추는 것: 이 도구 자신의 템플릿 문제, 잘못된 요청, 프레임워크와 애드온의 초기화 명령, 패키지 설치의 실패.

### 업데이트 대응 규칙 (공용 코어 문서 21절)

- **원인:** 종속 라이브러리나 외부 도구가 바뀌어 시작 코드가 맞지 않게 될 때, 에이전트가 어떻게 할지 정해져 있지 않았습니다.
- **변경:** 에이전트는 사용자에게 묻지 않고 바뀐 판에 맞춰 고칩니다. 패키지 판을 스스로 내리거나 고정하지 않고, 구조 규칙을 지키며 필요한 만큼만 고칩니다. 작업을 마칠 때 무엇이 바뀌어 어느 파일을 고쳤는지 보고합니다.
- 도구 설치나 약관 동의처럼 다른 문서가 묻게 한 일은 그대로 묻습니다.

### Sandbox 검사

- **원인:** 설치한 뒤 처음 켠 앱은 화면이 늦게 그려져, 검사가 "도구 상태" 버튼이 생기기 전에 눌렀습니다. 앱은 정상이었습니다.
- **변경:** 버튼이 보일 때까지 기다린 뒤 누릅니다.
- 다섯 타입을 실제로 만들어 보는 단계(`10-create-projects`)를 넣었습니다. 끝까지 만들어지면 통과이고, 생성 경고는 건수와 내용만 남깁니다.
- 생성이 아직 되는지만 볼 때는 `npm run qa:sandbox -- -CreateOnly`로 돌립니다 (앱 설치, 도구 설치, 만들기만, 10분쯤).

- 이미 만든 프로젝트의 규칙 문서와 시작 코드는 바뀌지 않습니다.

</details>

<details>
<summary>2026-10-24 · 화면 상태를 State 파일과 UIStateEdit로, 등록 목록 이름, Electron preload, 애드온 두 곳 (develop)</summary>

### 화면 상태: State 파일과 UIStateEdit

- **원인:** 상태를 바꾸는 길이 여럿(결과 사건, 상태 전이, Context의 Emit)이었고, 무엇을 어디서 판단하는지가 Panel마다 달랐습니다.
- **변경:** 상태의 정의(모양과 처음 값)는 Section마다 `controller/state/<SectionName>State.ts`에, Panel 자체의 칸은 `<Panel>State.ts`에 둡니다. 칸은 UI 요소 단위로 묶습니다.
- 상태를 바꾸는 길은 Controller가 내놓는 UIStateEdit(setter 묶음) 하나입니다. setter는 받은 값을 기록하기만 하고 조건을 두지 않습니다.
- 판단(늦게 온 결과, 함께 바뀌어야 하는 칸, 이미 떠 있는 창인지)과 화면에 보일 값의 계산은 Action이 합니다. Section은 자기 상태를 그대로 그립니다. Action 파일은 `actions/<영역>/` 폴더에 동사 하나씩 둡니다.
- 이 도구의 첫 화면, 확인 창, 도구 상태 창을 같은 꼴로 옮겼습니다.

### 규칙 문서

- Section이 자기 Panel의 Interface를 가져올 수 있고, React의 Section은 DOM을 다루는 `useRef`와 그것을 쓰는 `useEffect`를 둘 수 있습니다.
- Controller가 Action을 시작하는 경우에 "화면이 닫힐 때"를 넣었습니다.
- 웹 타입(Electron, Next.js, WXT): Panel과 Section의 CSS는 그 파일 옆에 두고, class 이름 앞에 그 Panel이나 Section을 가리키는 이름을 붙입니다.
- 명령에서 화면까지의 흐름도를 끝까지 이었습니다 (구독 Controller -> Action -> 상태 -> 다시 그리기).
- 같은 창이 이미 떠 있는지는 그 창을 띄우는 Action이 지금 상태를 읽어 가립니다. 화면 요청을 받는 Controller는 가르지 않습니다.

### 등록 목록 이름

- **원인:** 뿌리 클래스(`CommandManager.ts`, `ProcessBridgeManager.ts`)와 등록 목록(`CommandManagers.ts`, `ProcessBridgeManagers.ts`)이 끝의 s 하나만 달랐습니다.
- **변경:** `CommandManagerMap.ts`(Dart는 `command_manager_map.dart`), `ProcessBridgeManagerMap.ts`로 바꿨습니다. Action 등록표(`<Panel>ActionMap`)와 같은 꼴입니다.

### Electron preload

- **원인:** Electron 45부터 sandbox의 preload가 `events`를 풀지 못해, 개발 실행(`npm start`)에서 preload가 뜨지 않았습니다.
- **변경:** 새 프로젝트의 forge 설정에서 preload만 개발 서버를 끈 설정으로 묶습니다. preload를 고치면 앱을 다시 띄웁니다.

### 애드온

- Cloudflare Workers: `tsconfig.json`의 include에 binding 타입 경로(`.cloudflare/types/**/*.ts`)를 넣습니다. 안내서에 binding 타입이 언제 생기는지, binding을 처리 함수 안에서 가져오는 법(맨 위에서 import하면 `npm run build`가 실패), Tailwind 연결을 적었습니다.
- Supabase: 로그인하지 않은 상태에서 `GetCurrentIdentity()`가 오류 대신 `null`을 돌려줍니다.
- 이미 만든 프로젝트의 규칙 문서와 시작 코드는 바뀌지 않습니다.

</details>

<details>
<summary>2026-10-19 · 규칙 문서와 시작 코드: Action은 사용자 행동 하나, Action끼리 부르지 않음 (develop)</summary>

### Action과 Controller의 자리

- **원인:** Action이 Manager 함수 하나를 감싸는 얇은 꼴로 굳고, 행동의 흐름(여러 Manager 호출, 확인 창을 사이에 둔 흐름)이 Controller에 쌓였습니다. Controller에 무엇을 두는지 정한 기준도 없었습니다.
- **변경:** Action 하나는 사용자 행동 하나입니다. 입구는 `Run` 하나이고, 어떤 Manager를 어떤 순서로 부를지는 Action이 정합니다. Controller는 화면 상태를 갖고 Action을 고르며, Manager를 부르지 않습니다. Section은 Controller가 묶은 Action을 바로 부르고, Section 단위 하위 Controller는 두지 않습니다.
- 공용 상위 클래스를 시작 코드에 넣었습니다: `src/panels/Action.ts`, `src/panels/ActionTypes.ts` (Flutter는 `lib/panels/action.dart`). 결과는 `Success`와 `Fail`이고, 실패는 던지지 않고 `Fail`로 돌려줍니다. 상태 사건 하나만 보내는 일은 등록표에 한 줄로 적습니다.

### Action끼리 부르지 않기

- **원인:** 다음 일에 Action이 필요하다고 Action 안에서 다른 Action을 부르면서 흐름이 꼬였습니다.
- **변경:** Action은 다른 Action을 부르지 않습니다. 한 일에 Action이 여럿 필요하면 부르는 곳(Section의 처리 함수, root, Controller)이 앞 Action이 끝난 뒤에 다음 Action을 부르고, 결과만 보고 이어 갈지 멈출지 정합니다. 여러 곳에서 쓰는 절차는 Manager로 올립니다. Controller에 흐름이 조금 남는 것은 리뷰에서 P1로 보지 않습니다.
- 꺼진 버튼이 단축키로 눌렸을 때처럼 입력이나 조건이 맞지 않아 못 한 일은 `Fail`입니다. 확인 창은 `Result` 없이 확인은 `OnComplete()`, 취소는 `OnRequestClose('cancel')`로 알리고, 창의 버튼이 답을 보내는 것도 그 창의 Action이 화면 요청으로 합니다.

### 이 도구의 화면

- 첫 화면, 확인 창, 도구 상태 창을 같은 꼴로 옮겼습니다. 만들기와 미리 실행은 확인 Action 뒤에 실행을 시작하고, 다시 시도는 만들기와 같은 처리를 씁니다. 기존 폴더에 다시 시도하면 확인 창이 한 번 더 뜹니다.
- 이미 만든 프로젝트의 규칙 문서와 시작 코드는 바뀌지 않습니다.

</details>

<details>
<summary>2026-10-18 · 규칙 문서: Action의 실패 처리, LayeredPanel의 PanelId</summary>

### Action의 async 실패 처리

- **원인:** 규칙이 "async 흐름은 `try-catch`와 실패 처리 경로를 가진다"로 형식만 정했습니다. 같은 절이 Action의 상태 최종 반영을 막으므로, Action은 실패를 잡아도 화면에 알릴 수 없어 다시 던지는 코드만 늘었습니다.
- **변경:** Action은 실패를 던지지 않고 값으로 돌려줍니다. 사용자에게 알릴 실패면 그 실패를 담은 결과를, 아니면 대신할 값(읽기의 빈 값, 검사 결과의 false)을 돌려주고, 어떻게 보일지는 Controller가 정합니다. 돌려줄 값이 없는 흐름에서 실패를 넘기면 까닭을 주석으로 적습니다. 명령 Manager는 반대로 실패하면 오류를 던진다는 것도 같은 자리에 적었습니다(Electron, Flutter 데스크톱).

### LayeredPanel의 PanelId 상수

- **원인:** 창을 여는 Controller와 그리는 BasePanel이 같은 PanelId를 써야 하는데, 다른 Panel이 가져올 수 있는 Interface 파일에 그 상수를 둘 자리가 규칙에 없었습니다.
- **변경:** `LayeredPanel`의 Interface 파일에 그 창을 가리키는 식별자 상수(layered stack entry의 `PanelId`에 넣는 값)를 둘 수 있습니다. 그 밖의 값 상수는 지금처럼 두지 않습니다. 그 창을 여는 BasePanel의 Controller와 그리는 BasePanel root 파일은 이 상수를 가져다 쓰고, 그 문자열을 직접 적지 않습니다.
- 이미 만든 프로젝트의 규칙 문서는 바뀌지 않습니다.

</details>

<details>
<summary>2026-10-17 · 도구 설치 방식, 도구 상태 창, 생성 구조, 화면과 명령의 글 (develop)</summary>

### 도구 확인과 설치

- **변경:** WinGet을 쓰지 않습니다. Node.js, Git, Flutter SDK를 공식 배포처에서 직접 받아 SHA-256을 확인한 뒤 `%USERPROFILE%\develop` 아래에 풀고 사용자 PATH에 등록합니다. 관리자 권한이 필요 없습니다. 도구마다 클래스가 하나씩 있습니다(`src/managers/tool_install_manager/tools`).
- **변경:** GitHub CLI와 Python은 필요한 도구에서 뺐습니다. GitHub CLI는 올리기 문서를 따를 때 그 문서가 준비합니다. 새 프로젝트의 WorkDocs는 Python 스크립트 대신 `AgentWorks/WorkDocs/README.md`의 절차로 만듭니다.
- **변경:** 앱을 켠 뒤에 설치한 도구는 레지스트리의 사용자 PATH를 다시 읽어 찾습니다. PATH 밖에서 찾은 도구는 쓰지 않고 "PATH에 없음"으로 알립니다. 2026-10-13의 "GitHub CLI 설치 안내 및 설치 후 인식 오류" 수정은 WinGet과 GitHub CLI를 빼면서 대상이 없어져 빠졌습니다.

### 도구 상태 창과 지우기

- **변경:** 아래 버튼 줄의 `도구 상태`에서 도구마다 상태, 버전, 위치를 보고, 이 앱이 설치한 도구를 지울 수 있습니다. 명령은 `Tool.Status`, `Tool.Reset --Tool=<node|git|flutter>`입니다.
- **변경:** 설치와 지우기는 창을 멈추지 않습니다. 쓰는 중인 도구는 지우지 않고, 화면과 명령이 동시에 설치하거나 지우지 않으며, 중간에 끊겨도 다음 확인 때 정리합니다. 작업 중에 창을 닫으면 정리한 뒤에 꺼집니다.
- **변경:** zip으로 설치한 Node.js의 `npm install -g`가 공식 설치 프로그램처럼 `%APPDATA%\npm`에 들어갑니다. Node.js를 지워도 그 폴더는 남습니다.

### 프로젝트 생성과 화면·명령의 글

- **변경:** 프로젝트 생성은 타입마다 클래스 하나로 정리했습니다(`src/managers/project_builder_manager/builders`).
- **변경:** 화면의 글은 한국어, 명령(CLI)의 글은 영어로 나눴고, 명령의 JSON 답은 ASCII로만 씁니다. 새 프로젝트의 Electron과 Flutter 데스크톱 스타터에도 같게 들어갑니다.
- **변경:** 도구의 설치와 지우기를 깨끗한 Windows Sandbox에서 설치본으로 확인하는 `npm run qa:sandbox`를 더했습니다(`qa/sandbox/README.md`).

</details>

<details>
<summary>2026-10-17 · Cloudflare Workers 애드온: 요청 수 지침</summary>

### 주기적인 서버 호출로 Workers 하루 요청 한도를 거의 다 쓴 문제

- **원인:** Cloudflare Workers 애드온이 새 프로젝트에 넣는 규칙과 안내서가 빌드와 배포만 다루고, 코드가 쓰는 요청 수는 다루지 않았습니다. 그래서 에이전트가 1초마다 상태를 확인하는 코드를 넣었고, 무료 계정의 하루 요청 한도의 94%를 썼습니다. 1초 간격이면 하루 종일 열어 둔 화면 하나가 하루 86,400번 요청합니다.
- **변경:** 새 프로젝트의 `AGENTS.md`에 들어가는 애드온 규칙과 `CLOUDFLARE_WORKERS_NODEJS_GUIDE.md` 9절에 요청 수 지침을 넣었습니다. 코드는 플랜과 상관없이 요청을 아껴 짜고, 정해진 간격으로 서버를 부르는 코드는 하루 요청 수를 셈해 사용자에게 확인받은 뒤 넣습니다. 배포할 때는 올릴 계정의 Workers 플랜을 확인하고, 알 수 없으면 사용자에게 묻습니다. 이미 만든 프로젝트에는 적용되지 않습니다.

</details>

<details>
<summary>2026-10-13 · GitHub CLI 인식 및 드라이브 루트 생성 오류 수정</summary>

### GitHub CLI 설치 안내 및 설치 후 인식 오류

- **원인:** 앱이 받은 PATH에 WinGet이나 GitHub CLI 설치 위치가 없으면, 이미 설치된 도구를 찾지 못했습니다. WinGet을 찾지 못할 때는 GitHub CLI 안내에 `설치` 대신 `다시 확인`이 표시됐고, GitHub CLI를 설치한 뒤에도 실행 중인 앱의 PATH에 반영되지 않아 인식하지 못할 수 있었습니다.
- **변경:** 도구 점검 시 WindowsApps와 GitHub CLI 기본 설치 위치를 함께 탐색하고 앱 내부 PATH를 보강합니다. PC의 사용자 PATH는 변경하지 않습니다. 자동 설치 전에는 `winget --version`으로 실행 가능 여부를 확인하고, 사용할 수 없으면 원인과 앱 설치 관리자 준비 방법을 안내합니다. GitHub CLI 설치 후에도 설치 위치를 다시 확인해 앱 재시작 없이 이어서 사용할 수 있도록 했습니다.

### 드라이브 루트에서 프로젝트 생성 시 EPERM 오류

- **원인:** `--Path=D:\`로 프로젝트를 만들면 프레임워크 초기화 전에 부모 폴더인 `D:\`에 `mkdir`을 호출했습니다. Windows에서는 이미 존재하는 드라이브 루트에 재귀적 폴더 생성을 요청해도 `EPERM`이 발생해, Electron 생성 도구를 실행하기 전에 중단됐습니다.
- **변경:** 공통 폴더 준비 함수가 기존 디렉터리는 그대로 사용하도록 수정했습니다. 드라이브 루트에서도 생성 준비를 통과하며, 없는 폴더는 기존처럼 자동 생성합니다. 같은 경로에 파일이 있거나 실제 폴더 생성이 실패하면 오류를 계속 알립니다.

</details>
