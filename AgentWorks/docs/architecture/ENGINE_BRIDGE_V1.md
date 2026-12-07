# Engine Bridge V1

## 1) 목적
이 프로젝트는 화면(Electron 앱)과 프로젝트 생성 로직을 함께 가진다.
생성 로직은 TypeScript로 되어 있고 기능별 매니저로 나뉜다.
이 문서는 생성 로직이 어디 있고, 앱과 에이전트가 각각 어떻게 실행하는지 정리한다.

## 2) 프로젝트 배치
```text
project-bootstrap/
├─ src/
│  ├─ managers/          # 생성 로직. 기능별 매니저
│  ├─ managers/data/     # 기준 데이터를 읽어 들고 있는 매니저 (타입 데이터, 애드온 데이터)
│  ├─ assets/text_data/  # 그 데이터 파일 (json_data/project_types.json, addons.json). 코드와 함께 묶인다
│  ├─ managers/process_bridge/ # 메인 프로세스에서 돌고 화면이 부르는 매니저 (목록, 생성 실행, 도구 확인 · 설치, 운영체제 일)
│  ├─ define/            # 주인이 하나로 정해지지 않는 고정된 이름 (여러 매니저가 쓰는 프로젝트 타입의 이름, 도구 Id, 이벤트 이름)
│  ├─ core/services/     # 시작 코드가 넣은 것만 둔다 (CsvParser.ts)
│  ├─ core/infra/        # 파일, 프로세스 실행, Electron에 묻는 것, process bridge의 계약과 화면 쪽 끝
│  ├─ managers/command/  # 밖에서 온 명령을 받는 매니저 (프로젝트 만들기, 도구 확인과 설치, 화면 조작). 바탕 파일은 시작 코드와 같다
│  ├─ main.ts            # main. 시작 코드와 같다. `call`이 붙어 있으면 창 없이 그 명령만 처리하고, 아니면 창을 연다
│  ├─ app/desktop/       # 입구의 연결만: 창 만들기, process bridge 잇기, 명령의 길 잇기
│  └─ app, panels, ...   # Electron 앱
├─ bin/                  # 터미널에서 쓰는 실행 명령 (Windows용 .cmd)
├─ templates/            # 새 프로젝트로 복사되는 원본
│  ├─ types/<타입 이름>/  # 타입마다 한 폴더. 프로젝트 루트에 통째로 복사한다 (AGENTS.md, AgentWorks/…)
│  ├─ common/            # 모든 타입 공용. 통째로 복사한다 (AgentWorks/WorkDocs, 원격 저장소에 올리는 절차)
│  ├─ starter/<언어>/     # 여러 타입이 함께 쓰는 시작 코드 (Manager와 데이터 Manager의 바탕 클래스, CSV 파서). 설정이 파일마다 가리킨다
│  └─ addons/<애드온>/    # 선택형 애드온의 스캐폴드와 매뉴얼. 고른 것만 애드온 데이터에 적힌 대로 복사한다
├─ tests/                # 생성 로직 테스트 (node:test)
├─ AgentWorks/           # 이 프로젝트 자신의 문서
└─ AGENTS.md             # 이 프로젝트 자신의 지시문
```

- `templates/`는 순수 템플릿이다. 이 프로젝트의 작업 문서나 기획을 넣지 않는다.
- 루트의 `AgentWorks/`, `AGENTS.md`는 이 프로젝트 자신의 것이며 새 프로젝트로 복사되지 않는다.
- 새 프로젝트의 에이전트 문서는 `templates/types/<타입 이름>/`과 `templates/common/`을 그대로 복사한 것이다.
  복사 목록을 데이터에 적지 않고, 복사하면서 걸러 내거나 고쳐 쓰지도 않는다. 템플릿 폴더에 보이는 것이 그대로 프로젝트에 들어간다.
  - 타입 폴더에는 그 타입에 필요한 이야기만 쓴다. 다른 플랫폼의 예시나 선택지를 넣지 않는다.
  - 타입마다 폴더가 따로라서 같은 내용의 문서가 타입 수만큼 있다 (공통 아키텍처 규칙, 기획 참고 문서, 색인).
    공통 내용을 고칠 때는 다섯 폴더를 함께 고친다. 타입별로 다르게 다듬는 것은 자유다.
  - 규칙 문서는 `AgentWorks/docs/project-rules/` 바로 아래에 둔다. `architecture/`, `review/`, `platform/` 하위 폴더는 두지 않는다.
    파일 이름은 그대로다 (`ARCHITECTURE_RULES_*`, `REVIEW_SCORING_GUIDE_*`, `*_PLATFORM_PROFILE_*`).
  - 새 타입을 추가하려면 타입 데이터(`src/assets/text_data/json_data/project_types.json`)에 항목을 넣고 같은 이름의 폴더를 `templates/types/` 아래에 만든다.
    그 타입을 만드는 클래스(`project_builder_manager`)와 필요한 도구의 표(`tool_install_manager`)도 더한다. 아래 두 Manager의 설명에 무엇을 더하는지 있다.
  - 예외 하나: 프레임워크 도구가 `AGENTS.md`에 넣고 스스로 관리하는 블록(`<!-- BEGIN:이름 -->` … `<!-- END:이름 -->`)은
    템플릿으로 덮어쓴 뒤 끝에 다시 붙인다 (`TemplateManager`). 지금은 `create-next-app`의 `nextjs-agent-rules`가 해당한다.
    버리면 `next dev`가 그 블록을 다시 써 넣어서, 방금 만든 프로젝트에 커밋되지 않은 변경이 생긴다. 블록이 이미 있으면 `next dev`는 파일을 건드리지 않는다.
  - 비어 있는 폴더(`docs/architecture`, `docs/reports`, `planning/PANELS` 등)에는 `.gitkeep`을 두어 Git에 들어가게 한다.
  - 템플릿 문서는 만들어진 프로젝트 안에서 읽힌다. "부트스트랩이 복사하는 …"처럼 이 도구의 시점으로 쓰지 않는다 (`tests/type_templates.test.ts`).
  - 애드온은 고른 것만 그 위에 얹는다: 매뉴얼, `ADDON_INDEX.md`, `docs/INDEX.md`의 구조도와 "설치된 애드온" 항목, `AGENTS.md`의 `## Add-ons`.
  - `tests/template_copy.test.ts`는 타입 폴더의 파일 목록과, 만들어진 문서가 템플릿과 한 바이트도 다르지 않은지를 확인한다.
    `tests/type_templates.test.ts`는 타입 폴더에 다른 플랫폼 낱말이 없는지, 색인이 실제로 있는 것만 가리키는지를 확인한다.

## 3) 매니저
`src/managers/` 아래에 기능 하나당 매니저 하나를 둔다. 한 파일에 모으지 않는다.
모든 매니저는 `managers/Manager.ts`의 `Manager`를 상속하고, 어느 유형으로 봤는지를 `Type`에 적는다 (`managers/ManagerTypes.ts`의 `ManagerType`).
유형은 일곱이다. 어느 것에도 해당하지 않으면 매니저로 세우지 않는다.

| 유형 | `ManagerType` | 뜻 |
| --- | --- | --- |
| 기준 데이터 | `ReferenceData` | 기준 데이터를 읽어 들고 있으면서 조회하게 해 준다 |
| 보관 | `Keeper` | 화면보다 오래 남아야 하는 상태를 보관한다 |
| 외부 연동 | `Integration` | 파일, 프로세스, 외부 서비스처럼 바깥을 부르는 일을 묶거나 그 순서를 세운다 |
| 규칙 | `Rule` | 어디서 물어도 같은 답이 나와야 하는 정책, 검증, 계산 |
| 지휘 | `Conductor` | 다른 매니저들의 순서를 지휘한다 |
| 헬퍼 | `Helper` | 앱의 내용과 무관하게 여러 곳이 쓰는 도우미 기능을 맡는다. 이 도구에는 없다 |
| 명령 | `Command` | 밖에서 온 명령을 받아 다른 매니저에게 시킨다. 명령의 설명, 인자, 실행할 함수를 함께 가진다 |

| 매니저 | 유형 | 맡은 일 |
| --- | --- | --- |
| `generation_manager` | 지휘 | 전체 순서 지휘: 요청 검사, 도구와 폴더 확인, 타입을 `ProjectBuilderManager`에 보내 만들게 하기, 요약, 실패 안내, 경고 문서와 `log/bootstrap.log` 기록 |
| `process_bridge/catalog_manager` | 규칙 | 타입 데이터와 애드온 데이터를 함께 봐야 답할 수 있는 것: 화면이 쓰는 목록, 요청한 타입과 애드온의 검증, 그 조합으로 설치될 패키지 |
| `tool_install_manager` | 외부 연동 | 필요한 도구(Node.js, Flutter, Git)를 찾고, 준비됐는지 판단하고, 없으면 설치한다. 도구 하나가 클래스 하나다 (`tools/`). 자동 설치는 Windows 전용 |
| `project_builder_manager` | 외부 연동 | 타입마다 그 타입을 만드는 클래스를 하나씩 든다 (`builders/`). 타입을 받으면 그 클래스의 단계(만들기 전 검사, 프레임워크 초기화, 시작 파일, starter 정리, 추가 기능, 문서, Git, 만든 뒤 검증)를 차례로 부른다. 단계의 내용과 실행하는 명령은 타입의 클래스에 있다 |
| `scaffold_manager` | 외부 연동 | 표준 폴더, 타입별 panel-section 스캐폴드 |
| `addon_manager` | 외부 연동 | 애드온 스캐폴드, 패키지 설치, 애드온 매뉴얼 복사, 만든 뒤 검증 명령 실행 |
| `template_manager` | 외부 연동 | `templates/`의 AgentWorks, AGENTS.md 복사, 문서 색인 갱신 |
| `git_manager` | 외부 연동 | `.gitignore` 항목, 이 PC의 Git이 커밋 작성자를 정할 수 있는지 묻기. 저장소 초기화와 첫 커밋의 명령은 `ProjectBuilder.InitRepository`에 있다 |
| `data/project_type` | 기준 데이터 | 타입 데이터 (`ProjectTypeDataManager`, 가공한 정보는 `ProjectTypeInfo`) |
| `data/addon` | 기준 데이터 | 애드온 데이터 (`AddonDataManager`, 가공한 정보는 `AddonInfo`) |
| `bootstrap_task_manager` | 지휘 | 명령으로 시킨 일을 순서대로 한다: 프로젝트 만들기, 필요한 도구의 확인과 설치, 타입 목록. 일을 실행할 환경도 여기서 만든다. 진행 상황을 한 줄씩 내보내고 결과를 돌려준다. 명령 매니저가 부른다 |
| `command/project_command_manager` | 명령 | `Project.Create`, `Project.Preview`, `Project.Types`. 인자를 읽어 `BootstrapTaskManager`에 넘긴다 |
| `command/tool_command_manager` | 명령 | `Tool.Check`, `Tool.Install`. 인자를 읽어 `BootstrapTaskManager`에 넘긴다 |
| `command/screen_command_manager` | 명령 | `Screen.Read`, `Screen.Fill`, `Screen.Click`. 시작 코드가 넣은 것이다 |
| `process_bridge/tool_readiness_manager` | 지휘 | 필요한 도구의 확인과 설치 흐름. 화면의 도구 안내가 부르고, 명령과 생성 전의 확인도 같은 확인을 쓴다 |
| `process_bridge/generation_run_manager` | 보관 | 화면이 시킨 생성 하나를 들고 있으면서 진행 상황을 이벤트로 보낸다. 한 번에 하나만 실행한다 |
| `process_bridge/desktop_shell_manager` | 외부 연동 | 화면이 운영체제에 시키는 일: 폴더 고르기, 폴더가 있는지 보기, 폴더 열기, 클립보드에 복사 |
| `node_requirement_manager` | 규칙 | Node.js가 맞춰야 하는 버전 조건. 설치될 패키지가 요구하는 범위를 읽고, 어떤 버전이 만족하는지 가린다. 범위를 npm 레지스트리에 묻는 일은 `ToolInstallManager`가 한다 |
| `project_name_rule_manager` | 규칙 | 타입에 따라 프로젝트 이름이 지켜야 하는 규칙. 생성 엔진과 화면이 함께 쓴다 |
| `project_file_manager` | 외부 연동 | 생성된 프로젝트 안의 파일을 고친다 (쓰기, 지우기, JSON 고치기, 폴더 옮기기). 여러 매니저가 함께 쓴다 |
| `external_process_manager` | 외부 연동 | 생성 중에 외부 명령을 실행한다 (dry-run이면 건너뛰기, npm 패키지 설치, 검증 명령). 여러 매니저가 함께 쓴다 |

- `managers/process_bridge/` 아래의 매니저는 메인 프로세스에서 돌고 화면이 process bridge로 부른다. `ProcessBridgeManager`를 상속하고, 화면이 부를 수 있는 메서드를 `Exposed`에 적고, `ProcessBridgeManagerMap.ts`에 올린다.
- 생성 단계의 순서는 `GenerationManager.Run`만 안다. 데이터 매니저, 규칙형 매니저, 그리고 파일과 외부 명령을 다루는 두 매니저(`ProjectFileManager`, `ExternalProcessManager`)는 어느 매니저든 필요할 때 불러 쓴다.
- 매니저는 `GenerationContext`(엔진 폴더, 요청, 프로젝트 경로, 명령 실행기, 로그) 하나를 받아 일한다.
  타입과 애드온의 설정은 문맥에 싣지 않는다. 필요한 매니저가 데이터 매니저에서 찾는다.
- 파일과 프로세스는 `core/infra`의 `FileSystemAdapter`, `ProcessRunner`로만 다룬다.
- `tests/manager_types.test.ts`가 매니저마다 유형이 위의 표와 같은지, 표에 빠진 매니저가 없는지, 데이터 매니저가 `managers/data` 아래에만 있는지를 확인한다.

### 데이터 매니저
생성기도 Electron 프로젝트다. 새 프로젝트에 넣는 것과 같은 바탕 클래스를 쓰고, 같은 자리에 데이터를 둔다.

- 바탕 파일은 시작 코드(`templates/starter/typescript`)를 그대로 옮긴 것이다. 한 글자도 다르지 않다 (`tests/data_managers.test.ts`가 비교한다).
  `managers/Manager.ts`, `managers/ManagerTypes.ts`, `managers/data/`의 `DataTableRecord` · `DataTableRow` · `DataTable` · `DataTableManager` · `JsonDataManager`, `core/services/CsvParser.ts`.
  시작 코드를 고치면 생성기의 사본도 같이 고친다. 이 도구의 나머지 코드도 같은 표기를 쓴다 (매개변수까지 PascalCase, 주석은 한국어).
- 생성기의 데이터는 둘이고 모두 묶음 데이터다 (키 하나에 목록과 중첩된 값이 붙는다). 표는 없다.

| 데이터 | 파일 | Manager | 키 |
| --- | --- | --- | --- |
| 타입 | `src/assets/text_data/json_data/project_types.json` | `ProjectTypeDataManager` | 타입 이름 |
| 애드온 | `src/assets/text_data/json_data/addons.json` | `AddonDataManager` | 애드온 이름 |

- 두 Manager는 `JsonDataManager`를 상속한다. 원본을 키로 들고 있고, 그것을 가공한 정보(`ProjectTypeInfo`, `AddonInfo`)를 함께 들고 있다.
  가공한 정보는 데이터 파일에서 빠진 값을 빈 값으로 채운 것이다. 쓰는 쪽은 빠졌는지를 다시 묻지 않는다.
- `GetInstance()`로 얻는다. Manager 클래스마다 하나다.
- 데이터 파일은 `import`로 읽으므로 빌드할 때 코드와 함께 묶인다. 실행 파일 옆의 파일이 아니다. 그래서 데이터를 고치면 다시 빌드해야 한다.
  2026-10-09까지는 `config/bootstrap_config.json` 하나를 실행할 때 엔진 폴더에서 읽었다.
- 예외가 하나 있다. 엔진 폴더를 환경 변수(`PROJECT_BOOTSTRAP_ENGINE_ROOT`)로 바꿔 실행했고 그 폴더의 같은 자리(`src/assets/text_data/json_data/<이름>.json`)에 데이터 파일이 있으면,
  두 Manager의 `ReadSource`가 묶인 것 대신 그 파일을 읽는다 (`core/infra/EngineOverride.ts`). 파일이 없는 데이터는 묶인 것을 쓴다.
  묶인 데이터로는 만들 수 없는 상황(만든 뒤 검증 실패, Node.js 요구 미달)을 화면과 명령에서 다시 만들어 보려고 둔 길이다 (아래 5절).
  처음 쓸 때 한 번만 읽으므로 실행 중에 바꾼 것은 반영되지 않는다. 그 파일의 모양은 컴파일러가 봐 주지 않는다.
- 파일의 모양은 각 데이터 Manager 폴더의 자료형 파일에 있다 (`managers/data/project_type/ProjectTypeDataTypes.ts`, `managers/data/addon/AddonDataTypes.ts`).
  그 안에 들어가는 시작 파일 하나와 복사할 문서 하나의 모양은 그것을 받아 처리하는 매니저의 자료형 파일에 있다 (`managers/scaffold_manager/ScaffoldManagerTypes.ts`, `managers/template_manager/TemplateManagerTypes.ts`).
- 표의 CSV를 글자로 가져오는 webpack 규칙(`webpack.rules.ts`)과 모듈 선언(`src/declarations.d.ts`)도 새 Electron 프로젝트와 같게 들어 있다. 지금 생성기에는 표가 없어서 쓰는 곳은 없다.
- 데이터에서 찾은 값은 부르는 매니저가 넘긴다 (`ScaffoldManager.WriteScaffoldFile`). 받는 쪽이 데이터 매니저를 다시 부르지 않는다.
- 화면(renderer)은 데이터 매니저를 부르지 않는다. 화면이 쓰는 목록은 `CatalogManager.BuildCatalog`가 짜서 bridge로 넘긴다.

### 실행 순서
```text
GenerationManager.Run
├─ CatalogManager       템플릿 폴더 확인, 타입/애드온 검사 (타입과 애드온의 데이터는 데이터 매니저가 들고 있다)
├─ ProjectBuilderManager.Validate(타입)   0. 만들기 전 검사 (그 타입에서 쓸 수 없는 선택)
├─ ToolInstallManager   필요한 도구를 다시 찾고 준비됐는지 판단
└─ ProjectBuilderManager.Build(타입)      그 타입의 클래스(아래의 Builder)의 단계를 차례로 부른다
   ├─ [Framework]  Builder.InitFramework                (프레임워크 초기화를 켰을 때)
   ├─ [Scaffold]   Builder.WriteScaffold → Builder.PostProcess
   │                                                    (PostProcess는 프레임워크를 새 폴더에 초기화했을 때)
   ├─ [Addons]     Builder.ApplyAddons                  (애드온을 골랐을 때)
   ├─ [Documents]  Builder.CopyDocuments
   ├─ [Git]        Builder.InitRepository               (Git을 켰을 때)
   └─ [Verify]     Builder.Verify → AddonManager.RunVerification
                                                        (타입이나 고른 애드온에 검증 명령이 있고, 프레임워크를 초기화했을 때)
```

- 단계마다 하는 일은 그 타입을 만드는 클래스가 정한다 (`managers/project_builder_manager/builders/`).
  상위 클래스 `ProjectBuilder`가 단계 여덟을 정한다: 0 `Validate`, 1 `InitFramework`, 2 `WriteScaffold`, 3 `PostProcess`, 4 `ApplyAddons`, 5 `CopyDocuments`, 6 `InitRepository`, 7 `Verify`.
  타입의 클래스(`NodejsFront`, `WxtBrowserExtension`, `ElectronDesktop`, `FlutterDesktop`, `FlutterMobile`)는 모든 단계를 오버라이드하고, 다를 것이 없으면 상위를 부른다.
  타입의 파일 하나를 열면 그 타입의 단계가 모두 보이게 하려는 것이다. 클래스는 상위와 타입의 두 층뿐이다.
- 타입의 클래스는 위에서 아래로 읽으면 그 타입이 하는 일이 다 보이게 쓴다. 코드의 짜임보다 무엇을 실행하는지가 먼저 보여야 한다.
  - 실행하는 명령은 날것의 배열로 그 자리에 적는다 (`this.RunCommand(Context, '의존성 설치', ['npm', 'install', 'react@latest', …])`).
    명령마다 바로 위에 `// > `로 시작하는 줄로 터미널에서 칠 때의 모양(원형)을 적는다. `<...>`는 실행할 때 정해지는 값이다.
    원형과 명령이 어긋나지 않는지는 검사가 본다 (`tests/project_builder_manager.test.ts`).
    프레임워크 초기화 명령(`InitCommand`), 만든 뒤 검증 명령(`VerifyCommands`), 브라우저 확장의 린트 도구 예비 버전(`VerifiedLintTools`)처럼 정해진 값은 클래스 맨 위의 필드다.
    다섯 타입이 같은 Git 명령(`git init`, `git add`, `git commit`)은 상위 클래스의 `InitRepository`에 같은 방식으로 적는다.
  - 갈림은 삼항 연산자 없이 `if`로 적어 흐름이 보이게 한다.
  - 긴 시작 코드 글과 파일을 고치는 도우미는 같은 폴더의 `<타입>Support.ts`에 둔다. Flutter 두 타입은 도우미(`FlutterSupport.ts`)를 함께 쓰고, 정리의 흐름은 각 클래스에 같게 적는다.
  - 애드온이 실행하는 명령은 타입과 따로 노는 축이라 애드온의 데이터(`addons.json`)와 `AddonManager`에 있다.
  - 만들 폴더와 시작 파일의 목록처럼 길고 명령이 아닌 것은 타입의 데이터(`project_types.json`)에 있다.
- 단계의 순서와, 요청의 선택(프레임워크 초기화, 애드온, Git)에 따라 어느 단계를 부를지는 `ProjectBuilderManager.Build`가 쥔다. 단계 안에서 타입에 따라 갈리는 일은 그 타입의 클래스에 둔다.
  `GenerationManager`는 그 앞뒤(요청 검사, 도구와 폴더 확인, 결과 요약, 실패 안내)를 맡고, 타입을 보내 만들게 한다.
- 타입을 늘릴 때는 클래스 하나, `ProjectBuilderManager`의 등록 한 줄, 타입의 데이터 한 항목, 템플릿 폴더(`templates/types/<타입 이름>`)를 더한다. `ToolInstallManager`의 도구 표도 더한다 (도구 부분 참고).
  클래스의 타입과 데이터의 타입이 같은지, 클래스가 모든 단계를 오버라이드했는지는 검사가 본다 (`tests/project_builder_manager.test.ts`).
- Node.js의 요구 버전은 코드에 정해 두지 않고, 켤 때마다 npm 레지스트리에 묻는다.
  프레임워크가 요구 버전을 올려도 이 도구를 고치지 않고 따라가게 하려는 것이다.
  - 묻는 대상은 데이터에 적는다: 타입의 `node_requirement_packages`, 애드온의 `package_dependencies`와 `node_requirement_packages`.
  - npm 프로그램을 실행하지 않고 레지스트리의 주소(`<레지스트리>/<패키지>/latest`)를 직접 읽어, 그 안의 `engines.node`를 쓴다 (`core/infra/NpmRegistry.ts`).
    Node.js가 없는 PC에서도 물을 수 있고, npm 프로그램을 띄우는 것보다 빠르며, 기다리는 시간을 정할 수 있다.
    답은 "어느 버전 이상" 하나일 수도 있고, 여러 구간을 나열한 범위일 수도 있다.
  - 묻는 일은 초기화 때 한 번, 어느 타입과 애드온에서든 물을 수 있는 패키지 전부에 대해 한꺼번에 한다 (`ToolInstallManager.Initialize`).
    타입이나 설정을 고를 때는 물어 둔 것에서 그 설정의 패키지 것만 골라 쓴다. 그래서 고를 때 기다리는 일이 없다.
    답을 받지 못한 패키지(네트워크가 안 되거나 답이 늦음)는 모르는 것으로 둔다.
  - 범위가 여러 구간일 수 있으므로 "최소 버전 하나"로 줄이지 않고 범위 그대로 판정한다 (`semver`, `managers/node_requirement_manager/NodeRequirementManager.ts`).
    안내에는 지금 버전보다 높으면서 모두를 만족하는 가장 낮은 버전을 "필요 … 이상"으로 적고, 기준이 된 패키지 이름을 붙인다.
  - 타입의 `node_minimum`은 조사해 둔 바닥 값이다. 만들어진 프로젝트의 `node_modules` 전체가 요구하는 값을 조사해 얻었다 (2026-10-05).
    레지스트리의 답과 함께 본다. 주요 패키지가 적어 둔 요구보다 그 패키지가 끌고 오는 패키지의 요구가 더 높을 수 있고(웹 앱이 그렇다),
    레지스트리에 묻지 못했을 때도 이 값은 볼 수 있어서 둔다. 바닥이므로 레지스트리의 답이 올라가는 것을 막지 않는다.
  - 데이터에 묻는 대상도 바닥 값도 없는 타입은 Node.js 클래스의 기본 최소 버전으로 본다.
- 바깥 도구의 버전은 고정하지 않는다. 생성 도구는 `@latest`로 부르고(`create-next-app`, `wxt`, `create-electron-app`, `vinext`),
  도구가 직접 넣는 패키지도 최신을 넣는다. 큰 번호를 묶어 두면 그 번호가 낡았을 때 이 도구를 고쳐야 하기 때문이다.
  대신 프레임워크의 템플릿이 바뀌면 정리 코드가 그 자리를 찾지 못할 수 있다. 그때는 조용히 넘기지 않는다.
  그 일 하나만 건너뛰고, 하려던 일과 찾지 못한 것을 경고로 남긴 뒤 다음 일을 한다 (`ProjectFileManager.EditFrameworkFile`, 오류는 `FrameworkFileChangedError`).
  만든 뒤 검증은 방금 만든 프로젝트가 자기 검사를 통과하는지 확인하고, 통과하지 않으면 그것도 경고로 남긴다.
  경고가 있으면 만든 프로젝트에 `AgentWorks/GENERATION_WARNINGS.md`를 쓴다. 그 프로젝트의 `AGENTS.md`가 이 파일을 가장 먼저 읽게 하고,
  그 프로젝트의 에이전트가 공용 코어 문서 21절에 따라 처리한다. 생성은 성공(종료 코드 0)으로 끝난다.
  화면은 끝내지 못한 일의 수를, 명령의 답은 `Warnings`(일마다의 글)와 `WarningsFile`을 함께 알린다.
  경고 문서의 머리말은 만드는 쪽의 글이고, 항목은 실행 기록처럼 실행한 쪽의 말로 적는다 (명령으로 만들면 영어).
  이 도구 자신의 템플릿이 없거나 틀린 것, 프레임워크와 애드온의 초기화 명령(그 명령에 넣을 값을 프로젝트에서 읽지 못한 경우 포함)이나
  패키지 설치의 실패는 지금처럼 멈춘다.
- 문서에는 구체적인 요구 버전을 적지 않는다. 새 프로젝트로 나가는 문서(템플릿, 애드온 안내서)와 이 문서 모두 그렇다.
  버전은 만들 때 정해지므로 문서에 적은 숫자는 곧 틀린 말이 된다. 방식만 적는다.
- 타입별 시작 파일(`AppShell`, 시작 화면 등)은 타입 데이터의 `scaffold_files` 한 곳에만 적는다.
  내용은 거기에 바로 적거나(`content`), 거기서 가리키는 파일에 둔다(`content_file`, 엔진 폴더 기준의 경로).
  길거나 여러 타입이 함께 쓰는 것은 파일로 둔다. 지금은 Manager 바탕 클래스와 CSV 파서가 그렇다 (`templates/starter/typescript`, `templates/starter/dart`).
  TypeScript 세 타입이 같은 Manager 파일을, Flutter 두 타입이 같은 파일을 가리킨다. Dart 파일 안의 `{project_name}`은 패키지 이름이 된다.
  데스크톱 두 타입에는 명령 계통(밖에서 `<앱> call <명령>`으로 앱을 부르는 길)의 파일이 더 들어간다 (`templates/starter/electron`, `templates/starter/flutter_desktop`). 모바일에는 없다.
  새 프로젝트의 데이터 Manager는 둘이다. 행과 열로 된 표는 `DataTableManager`(`DataTableRecord`로 읽어 `DataTableRow`를 만들고 `DataTable`에 담는다),
  키 하나에 묶음이 붙는 JSON은 `JsonDataManager`가 맡는다. 표의 원본은 웹 앱만 JSON이고 나머지 타입은 CSV다.
  그래서 CSV 파서는 웹 앱의 시작 파일에 넣지 않는다. 바탕 Manager가 파서를 가져오지 않으므로 같은 Manager 파일이 웹 앱에서도 컴파일된다.
  데스크톱 앱(Electron)은 CSV를 글자로 가져오는 webpack 규칙과 모듈 선언이 있어야 해서, 정리 코드가 만들 때 넣는다 (`ElectronDesktopSupport`의 `AddCsvRule`, `AddCsvModuleDeclaration`).
  데이터 파일을 두는 폴더도 시작 파일로 만든다 (`.gitkeep`). 표는 `text_data/table`, 키에 묶음이 붙는 JSON은 `text_data/json_data`다.
  TypeScript 세 타입은 `src/assets/text_data/…`에 둔다. `src` 아래라서 기존 `@/` 별칭으로 가져오고, 별칭이나 빌드 설정을 더 넣지 않는다.
  프로젝트의 맨 위에 두지 않은 까닭: 브라우저 확장은 템플릿의 맨 위 `assets`를 `src/assets`로 옮기므로 데이터 폴더가 함께 옮겨지고, 세 타입에 별칭을 각각 넣어야 한다.
  Flutter 두 타입은 관례대로 맨 위 `assets/text_data/…`에 두고, 정리 코드가 `pubspec.yaml`에 asset으로 등록한다.
  이 파일들은 이 도구의 코드가 아니라 새 프로젝트의 코드다. 표기도 새 프로젝트의 규칙 문서를 따른다 (매개변수까지 PascalCase, 주석은 한국어).
  그래서 이 도구의 린트에서는 빼고(`.oxlintrc.json`), `tests/starter_code.test.ts`가 임시 폴더에 시작 파일을 만들어 그 프로젝트의 설정으로 컴파일하고 실행한다.
  TypeScript와 Dart가 같은 입력에 같은 답을 내는지도 거기서 본다 (`tests/starter_probe/`).
  `Scaffold` 단계(`ScaffoldManager`)는 없는 파일만 쓰고, 프레임워크 템플릿이 이미 만든 파일을 바꿔야 할 때는
  정리 코드가 타입 데이터의 같은 내용을 가져와 덮어쓴다(`ScaffoldManager.WriteScaffoldFile`).
  그래서 프레임워크 초기화를 켰을 때와 껐을 때 시작 파일이 같다. 내용 안의 `{project_name}`은 입력한 이름으로 바뀐다.
  정리 코드에 내용이 남아 있는 것은 프레임워크가 있을 때만 뜻이 있는 파일뿐이다: 데스크톱 앱(Electron)의 `src/main.ts`
  (Forge의 webpack이 넣어 주는 값을 쓴다), 브라우저 확장의 화면 엔트리, Flutter의 `test/widget_test.dart`.
  같은 파일을 정리 코드에 다시 적으면 켰을 때와 껐을 때의 결과가 갈리므로 테스트가 둘을 비교한다.
- `GitManager`는 `.gitignore`에 엔진이 관리하는 줄을 덧붙인다. 브라우저 확장에는 `.env*`도 넣는다. WXT 예제의 `.gitignore`에는
  환경값 파일이 빠져 있고, `.env.publish`와 `.env.submit`에는 스토어 제출용 비밀값이 들어가기 때문이다 (웹 앱은 `create-next-app`이 같은 줄을 넣는다).
  데스크톱 앱(Electron)에는 빌드 결과물 폴더(`.webpack/`, `out/`)를 넣는다. Forge의 템플릿이 `.webpack`을 빠뜨린 적이 있어서다.
  이미 있는 줄인지는 줄 단위로 비교한다.
- Git은 `git -c core.safecrlf=false add .`로 파일을 추가한다 (`ProjectBuilder.InitRepository`). Windows의 Git이 파일마다 내는 줄바꿈 경고(수십 줄)를
  이 실행에서만 끄는 것이다. 줄바꿈 처리 방식과 사용자의 Git 설정은 바꾸지 않는다.
- 대괄호는 단계 이름(`GenerationStepId`)이다. 단계의 시작과 끝을 `RunReporter`로 알리고, 화면의 진행 표시는 이 신호를 그대로 쓴다.
- 생성 쪽(`GenerationManager`, 타입의 빌더, `AddonManager`, `CatalogManager`)은 문장을 만들지 않는다. 한 일과 멈춘 까닭을 값으로 알린다
  (`src/define/MessageTypes.ts`의 `GenerationMessage`). `RunReporter`를 구현한 쪽이 글로 바꾼다: 화면은 `Strings.ts`의 한국어, 명령은 `BootstrapTaskStrings.ts`의 영어.
  실행 기록(`log/bootstrap.log`)은 실행한 쪽의 말로 남는다 (`RunReporter.Say`): 화면에서 만들면 한국어, 명령으로 만들면 영어.
  사람이 할 일이 쪽마다 다른 안내(예: 같은 이름의 폴더가 있을 때, 명령은 `--Reuse=true`, 화면은 "기존 폴더에 추가")는 그 쪽의 표에만 있다.
  파일 모양의 진단처럼 내부의 상세 원인(`Detail`)은 영어 기술 문장이다. 새 프로젝트에 써 넣는 글(`AGENTS.md`, 문서, 시작 파일)은 만드는 쪽의 내용이라 이 분리의 대상이 아니다.
- 화면의 실행 로그가 줄을 성공, 경고, 오류로 칠하는 것도 글이 아니라 알림의 `Key`로 정한다. 외부 명령이 낸 줄만 글로 본다 (`ClassifyRunMessage`).
- 고르지 않은 단계는 알리지 않는다.
- `Verify`는 프로젝트를 다 만든 뒤 검증 명령을 돌리는 단계다. 타입의 것(타입 클래스의 `VerifyCommands`)을 먼저,
  고른 애드온의 것(애드온 프로필)을 그 다음에 실행한다. 통과하지 않은 명령이 있어도 나머지를 끝까지 돌리고,
  통과하지 않은 명령마다 타입의 검증인지 어느 애드온의 검증인지 담아 경고로 남긴다. 생성은 성공으로 끝낸다.
  배경은 `ADDON_TEMPLATE_ARCHITECTURE_V1.md`의 4-1에 있다.
- 타입의 검증은 starter를 정리한 프로젝트(프레임워크를 초기화했고 기존 폴더에 추가하지 않은 경우)에서만 실행한다.
  검증이 쓰는 스크립트를 starter 정리 때 넣기 때문이다. 브라우저 확장은 `npm run lint`, 데스크톱 앱(Electron)은 `npm run lint`와 `npx tsc --noEmit`,
  Flutter 두 타입은 `dart analyze --fatal-infos`와 `flutter test`를 돌린다. 정적 검사에 `flutter analyze`를 쓰지 않는 까닭은,
  Windows에서 프로젝트의 경로에 한글이 있으면 그 명령이 검사하기 전에 실패로 끝나기 때문이다 (종료 코드 255). `dart analyze --fatal-infos`는 같은 검사를 하고 그런 경로에서도 된다.
- Flutter 두 타입의 `PostProcess`는 `flutter create`가 만든 것에서 네 군데만 바꾼다:
  `lib/main.dart`(타입 데이터의 시작 파일로), `test/widget_test.dart`(`AppShell` 기준으로), `analysis_options.yaml`, `pubspec.yaml`.
  `pubspec.yaml`에는 데이터 폴더 둘을 asset으로 넣는다 (`uses-material-design: true` 줄 아래). 그 줄이 없거나 assets 항목이 이미 있으면 그 파일은 바꾸지 않고 경고로 남긴다.
  분석 설정과 `pubspec.yaml`은 따로 고친다. 하나가 맞지 않아도 다른 하나와 나머지 일은 한다.
  분석 설정에서는 이름 린트 두 가지(`non_constant_identifier_names`, `constant_identifier_names`)를 끈다.
  규칙 문서가 식별자를 PascalCase로 쓰라고 해서, 켜 두면 규칙 문서대로 쓴 코드가 완료 기준(`dart analyze --fatal-infos`)을 통과하지 못한다.
  `linter:` 아래의 `rules:` 줄을 찾아 그 밑에 넣고, 찾지 못하면 그 파일은 바꾸지 않고 무엇을 찾지 못했는지 경고로 남긴다.
  규칙 문서의 완료 기준에는 포매터 검사(`dart format`)가 없다. Dart 포매터는 중괄호 모양을 바꿀 수 없어서 규칙 문서의 Allman 중괄호와 함께 쓸 수 없다.
- 만드는 데는 필요 없지만 그 타입을 쓰려면 알아야 하는 것은 타입 데이터의 `post_create_notes`에 안내의 이름(`PostCreateNote`)으로 적는다. 결과 요약 끝에 "다음에 확인할 것"으로 나온다.
  글은 화면(`Strings.ts`)과 명령(`BootstrapTaskStrings.ts`)의 표에 있다. 데이터에는 화면과 명령에 보이는 글을 두지 않는다.
  지금은 모바일 앱에만 있다: 기기나 에뮬레이터에서 실행하려면 Android Studio나 Xcode가 필요하다는 것과, 준비 방법이 적힌 문서의 위치.
  이 도구는 그것들을 설치하지 않는다. 용량이 크고, 첫 실행에서 사용자가 구성해야 하고, SDK 약관에 사용자가 직접 동의해야 해서다.
  대신 새 프로젝트의 모바일 플랫폼 프로필 문서("기기 실행 환경")가 에이전트에게 확인(`flutter doctor`)과 안내, 동의를 받은 뒤의 설치 절차를 알려 준다.
- 프로젝트 이름의 규칙은 `ProjectNameRuleManager`(`managers/project_name_rule_manager/`) 한 곳에 있고 생성 엔진과 화면이 함께 쓴다.
  웹 앱과 브라우저 확장은 npm 패키지 이름, Flutter 두 타입은 Dart 패키지 이름(소문자, 숫자, 밑줄, 숫자로 시작하지 않음)이다.
  Flutter의 이름은 `lib` 아래의 import(`package:<이름>/…`)에도 들어가므로 프레임워크 초기화를 꺼도 본다.
  예약어처럼 여기서 보지 않는 것은 `flutter create`가 알려 주고, 실패 안내에 그 경우를 적어 둔다.
- 화면은 목록(`EngineCatalog`)의 `VerifyCommandsByType`과 애드온의 `VerifyProjectTypes`로 "만든 뒤 검증" 단계를 보여줄지 정한다.
- `AddonManager.CopyDocuments`는 애드온 매뉴얼과 색인을 넣은 뒤, 새 프로젝트의 루트 `AGENTS.md`에 `## Add-ons` 항목을
  덧붙인다. 에이전트가 문서 색인을 따라가지 않아도 애드온 규칙을 읽게 하려는 것이다 (`ADDON_TEMPLATE_ARCHITECTURE_V1.md`의 4-2).
- 브라우저 확장 타입의 `PostProcess`(`WxtBrowserExtension`)는 WXT 예제를 규칙 문서의 구조에 맞게 정리한다:
  `entrypoints/`와 `assets/`를 `src/` 아래로 옮기고 (`src/assets`에는 데이터 폴더가 이미 있으므로 그 안으로 합친다), 고른 화면의 `main.tsx`를 `AppShell`을 띄우는 시작점으로 바꾸고,
  `index.html`을 그 화면에 맞게 다시 쓰고(제목은 프로젝트 이름, 팝업용 메타는 팝업에만), 예제의 카운터 화면과 `content.ts`를 지운다.
  예제의 `content.ts`는 google.com에 주입되는 스크립트라 그대로 두지 않는다.
- WXT 예제에는 린트가 없어서 규칙 문서의 완료 기준(`npm run lint`)을 쓸 수 없다. `WxtBrowserExtension.PostProcess`가 ESLint를 넣는다:
  `eslint.config.mjs`, `package.json`의 `lint` 스크립트(`eslint .`), 그리고 린트 도구 다섯 개.
- 린트 도구의 버전은 코드에 정해 두지 않는다. 이 도구를 고치지 않아도 새 프로젝트가 최신을 받게 하려는 것이다.
  1. `npm install` 뒤에 `npm install -D <이름>@latest …`로 최신을 넣는다. 버전은 npm이 `package.json`에 적는다.
     `@latest`를 붙여야 한다. 이름만 적으면 npm이 WXT가 끌고 온 다른 큰 버전의 ESLint를 그대로 쓰려다 `ERESOLVE`로 실패한다.
  2. 설치가 실패하면(최신끼리 서로 맞지 않는 날) 예비 버전(`WxtBrowserExtension.VerifiedLintTools`)으로 넣는다.
  3. 최신이 들어갔으면 `npm run lint`를 한 번 돌려 보고, 통과하지 못하면 예비 버전으로 되돌린다 (`WxtBrowserExtension`의 `CheckLintTools`).
     애드온의 코드가 들어간 뒤에도 한 번 더 본다 (`WxtBrowserExtension.ApplyAddons`). 둘 다 Git 커밋보다 앞이라 첫 커밋에는 통과한 쪽이 들어간다.
  4. 이미 예비 버전이 설치되어 있으면(최신이 예비 버전과 같은 날 포함) 3번은 건너뛴다. 되돌릴 곳이 없기 때문이다.
     그때의 실패는 맨 끝의 `Verify`가 알린다.
- 예비 버전은 범위가 아니라 버전 하나씩이다. 함께 넣어 린트 통과를 확인한 조합이어야 하기 때문이다 (2026-10-04 확인).
  최신도 예비 버전도 맞지 않으면 `Verify`가 경고로 알리고, 그때 예비 버전을 새로 확인한 조합으로 바꾼다.
- 데스크톱 앱(Electron) 타입의 `PostProcess`(`ElectronDesktop`)는 Forge의 webpack + TypeScript 템플릿을 우리 구조로 바꾼다.
  템플릿에서 건드리는 곳은 여섯이다. 그 자리를 찾지 못하면 그 일만 건너뛰고, "Electron Forge 템플릿의 모양이 달라져 정리하지 못했습니다"를 까닭으로 경고에 남긴다.
  1. Forge 설정의 renderer 시작점을 `src/app/frontend/main.tsx`로 바꾼다.
  2. Forge 설정의 preload를 renderer 설정에 개발 서버를 끈 것(`devServer: false`)을 더한 설정으로 묶는다.
     개발 실행(`npm start`)에서 개발 서버가 preload에 넣는 새로고침 코드는 `require('events')`를 하는데, Electron 45부터 sandbox의 preload는 Node 기본 모듈(`events`, `timers`, `url`)을 내주지 않아 preload가 뜨지 않는다.
     preload 하나만 띄운 앱으로 Electron 44.7은 되고 45.0은 안 되는 것을 확인했다 (2026-10-24). 대신 새 프로젝트에서 preload를 고치면 앱을 다시 띄워야 한다.
  3. 두 webpack 설정(main, renderer)에 `@` 별칭을 넣는다. `tsconfig.json`의 `paths`만으로는 타입 검사만 통과하고 실행이 안 된다.
     preload도 renderer 설정으로 묶이므로 둘 다 필요하다.
  4. `tsconfig.json`에 `jsx`와 `@/*` 경로를 넣는다.
  5. `package.json`: `productName`을 입력한 이름 그대로 두고(Forge는 소문자로 바꿔 적는다), 린트 스크립트에서 포매터 검사를 뺀다.
  6. `package.json`: `@vercel/webpack-asset-relocator-loader`를 만들 때 깔린 판으로 고정해 적는다 (`npm install -D --save-exact`로 다시 적어서 잠금 파일과도 맞춘다).
     Forge가 맞는 판을 골라 깔지만 `package.json`에는 범위로 적히기 때문이다. 판의 숫자는 코드에 없고, 깔린 것을 읽는다. 깔려 있지 않으면 아무것도 하지 않는다.
     까닭은 이 문서의 끝(이 도구 자신의 도구 구성)에 있다.
- Forge 템플릿의 포매터 검사는 규칙 문서의 코드 모양(Allman 중괄호, 4칸 들여쓰기)을 전부 오류로 본다. 그래서 포매터와 그 설정은 빼고 린터만 남긴다.
  린터 설정은 문제를 오류로 알리게 바꾼다. 템플릿의 기본은 경고라서 린트가 실패하지 않는데, 규칙 문서는 린트를 완료 기준으로 쓴다.
  템플릿이 다른 린트 도구를 쓰게 되면 린트 설정은 건드리지 않고 템플릿의 것을 그대로 둔다.
- 시작 코드(`main.ts`, `preload.ts`, `app/desktop`, `app/frontend`, `design`)는 `ElectronDesktop.PostProcess`가 쓴다. 규칙 문서대로 `@/` 경로를 쓰고,
  preload가 내놓는 bridge의 이름은 `ProcessBridge`다. React와 그 타입은 `@latest`로 설치한다.
- Next.js 타입의 `PostProcess`(`NodejsFront`)는 `package.json`에 `typecheck`를 넣는다. 순서대로 세 가지를 한다:
  개발 서버가 남긴 타입(`.next/dev/types`) 삭제, `next typegen`, `tsc --noEmit`.
  규칙 문서의 완료 기준도 `npx tsc --noEmit`가 아니라 `npm run typecheck`다.
  - `.next/dev/types`를 지우는 이유: 개발 서버가 꺼진 동안 page나 route를 지우면 그 폴더의 타입이 지운 파일을 계속 가리켜
    `tsc`가 실패한다. `next typegen`은 그 폴더를 다시 만들지 않는다. 서버가 켜진 동안 지워도 문제없다는 것을 확인했다.

## 4) 에이전트 / 명령 실행
앱 실행 파일 하나가 두 가지로 동작한다. 그냥 실행하면 창이 열리고, `call`을 붙이면 창 없이 그 명령만 처리하고 끝난다.
별도의 CLI 프로그램은 없다. 새 Electron 프로젝트의 시작 코드가 넣는 명령 계통(`managers/command`)을 그대로 쓴다. 화면의 "실행 명령"이 보여주는 것이 이 형식이다.

```text
project-bootstrap call --list                       명령의 목록 (이름, 설명, 인자)
project-bootstrap call Project.Create --ProjectType=<타입> --Name=<이름> --Path=<폴더> [인자]    프로젝트를 만든다
project-bootstrap call Project.Preview ...          만들지 않고 과정만 본다 (Project.Create와 같은 인자). 도구는 확인하지 않는다
project-bootstrap call Project.Types                타입과 추가 기능의 목록
project-bootstrap call Tool.Check --ProjectType=<타입> [인자]     필요한 도구가 준비됐는지 본다
project-bootstrap call Tool.Install --ProjectType=<타입> [인자]   필요한데 없는 도구를 설치한다
project-bootstrap call Tool.Status                  도구마다 이 PC에서의 지금 모습을 본다 (아무것도 바꾸지 않음)
project-bootstrap call Tool.Reset --Tool=<도구>     이 앱이 설치해 둔 도구 하나를 지운다 (node, git, flutter)

--Path=<폴더>              만들 위치. 절대 경로로 적는다
--Framework=false          프레임워크 초기화를 하지 않는다 (적지 않으면 한다)
--Git=false                Git 저장소를 만들지 않는다 (적지 않으면 만든다)
--Reuse=true               같은 이름의 폴더가 있으면 그 안에 추가한다
--Screen=<화면>            브라우저 확장의 기본 화면: popup, sidepanel, options, newtab
--Addons=<이름,이름>       추가 기능. 여럿이면 쉼표로 잇는다
```

- 명령의 이름과 인자는 명령 매니저의 `Commands`에만 적혀 있다 (`ProjectCommandManager`, `ToolCommandManager`). 위의 표는 옮겨 적은 것이고, 기준은 `call --list`다.
- 답은 표준 출력의 JSON 한 줄이다. 성공이면 `{"Ok":true,"Result":…,"Via":"standalone"}`, 실패면 `{"Ok":false,"Error":"…","Via":"standalone"}`.
  - `Project.Create`, `Project.Preview`의 `Result`는 프로젝트 폴더(`ProjectRoot`), 미리 보기인지(`IsPreview`), 생성기가 끝내지 못한 일의 글(`Warnings`)과 그 경고 문서(`WarningsFile`)다. `Project.Types`는 타입과 추가 기능의 목록, `Tool.Check`와 `Tool.Install`은 준비됐는지(`IsReady`)와 도구마다의 상태(`Tools`)다.
  - `Tool.Check`는 준비되지 않은 도구가 있어도 실패가 아니다 (`IsReady`가 `false`). `Project.Create`와 `Tool.Install`은 일을 마치지 못하면 실패다. `Project.Create`는 끝내지 못한 일(경고)이 있어도 프로젝트를 다 만들었으면 성공이다.
  - JSON은 ASCII만으로 적는다. 한글 경로 같은 값은 `\uXXXX`로 나가고, JSON으로 읽으면 원래 글자가 된다. 받는 터미널의 코드 페이지(Windows PowerShell 5.1의 기본은 OEM 코드 페이지)와 상관없이 깨지지 않게 하려는 것이다.
- 명령의 글(명령과 인자의 설명, 오류, 진행 줄)은 영어다. 외부 명령이 낸 줄만 받은 그대로 나간다.
  화면의 글(한국어)과 따로 적는다: 화면은 `Strings.ts`, 명령은 명령 Manager의 `Commands`와 `BootstrapTaskStrings.ts`. `Strings.ts`의 글은 화면만 쓴다.
- 오래 걸리는 명령의 진행 상황(만드는 과정의 로그, 도구의 상태, 설치 진행)은 표준 오류로 한 줄씩 나온다. 답과 섞이지 않는다. 실패했을 때는 마지막 몇 줄이 `Error`에도 들어간다.
- 종료 코드: 0 성공, 1 실패, 2 쓰는 법이 틀림 (명령 이름이 없거나 인자에 값이 없을 때).
- 타입과 추가 기능의 이름은 `Project.Types`가 사람이 읽는 이름과 함께 준다 (예: `nodejs-front`는 Web app). 타입의 이름은 명령의 표(`BootstrapTaskStrings.ts`의 `TypeLabels`)에 있다.
  화면의 타일 이름은 `Strings.ts`에 따로 있다. 추가 기능의 이름은 애드온 데이터의 `label`(제품 이름)이다.
  추가 기능은 설명도 함께 준다 (`TaskStrings.AddonSummaries`). 이름만으로는 언제 넣는지 알기 어렵기 때문이다 (예: Cloudflare에 배포하려면 `cloudflare-workers`).
  애드온 데이터의 `summary`는 새 프로젝트의 애드온 문서에 들어가는 개요다. 화면과 명령은 각자의 표(`Strings.AddonSummaries`, `TaskStrings.AddonSummaries`)를 쓴다.
- 타입을 주는 인자의 이름은 `ProjectType`이다. `Type`으로 지으면 `--Type=값`이 Electron의 실행 옵션(`--type`. Windows에서는 대소문자만 달라도 겹친다)으로도 읽혀서, 앱의 코드가 돌기 전에 답 없이 끝난다.
- 만들 위치는 절대 경로만 받는다. 떠 있는 앱으로 넘어간 명령은 그 앱의 프로세스에서 돌고 상대 경로는 그 앱의 현재 폴더를 기준으로 풀리므로, 어디서 실행해도 같은 뜻인 경로만 받는 것이다.
- 이 저장소에서 바로 쓸 때:
  - 먼저 `npm run package`로 앱을 묶는다. 결과는 `out\` 아래에 생기고 Git에는 들어가지 않는다. 저장소를 새로 받았으면 `out\`이 없다.
  - Windows에서 명령은 `out\project-bootstrap-win32-x64\resources\bin\project-bootstrap.cmd`로 실행한다.
  - 저장소 루트의 `bin\project-bootstrap.cmd`는 묶은 앱에 들어가는 원본이다. 루트에서 직접 부르면 실행 파일을 찾지 못한다.
  - 소스나 `templates`를 고친 뒤에는 다시 묶어야 묶은 앱에 반영된다.
- 흐름: `main.ts` → `app/desktop/CommandMode`(명령으로 실행됐을 때의 처리. 시작 코드의 것) → `managers/command/CommandCall`(인자를 정의와 견주고 명령에 넘긴다) → `ProjectCommandManager` · `ToolCommandManager` → `BootstrapTaskManager` → `GenerationManager.Run`. 앱의 "프로젝트 만들기"도 같은 `Run`을 부른다.
- 명령 매니저 둘은 `TaskCommandManager`(`managers/command`)를 상속한다. 일을 실행할 환경을 열어 일을 시키고 끝나면 닫는 바탕 클래스다. 실패했을 때는 마지막에 나온 진행 상황 줄을 까닭으로 삼아 답한다.
- 일을 실행할 환경(템플릿 폴더, 명령 실행기, 진행 상황을 내보내는 함수)은 `BootstrapTaskManager`가 만든다 (`OpenEnvironment`). Ctrl+C를 받으면 실행 중인 외부 명령을 멈추게 걸어 두는 것도 여기다. 명령 매니저는 `core/infra`를 직접 부르지 않는다 (규칙 문서 8-9).
- 떠 있는 앱으로 넘기는 통로는 묶은 앱에서 닫혀 있다 (`core/config/CommandProfile.ts`, 시작 코드의 기본값). 그래서 묶은 앱의 명령은 창이 떠 있어도 항상 그 실행에서 처리된다.
  개발 실행(`npm start`)에서는 통로가 열린다. 이때 보낸 명령은 떠 있는 앱 안에서 실행되고, 화면 조작 명령(`Screen.Read`, `Screen.Fill`, `Screen.Click`)으로 이 도구의 화면을 조작할 수 있다. 화면의 요소에는 `data-ue-name` 이름표가 붙어 있다.
- `call`이 아닌 낱말을 붙이면 실행 파일은 창을 연다 (시작 코드가 그렇다). 창을 열면 명령으로 부른 쪽이 창이 닫힐 때까지 멈추므로, 감싸는 파일(`resources\bin\project-bootstrap.cmd`)이 `call`이 아닌 낱말을 받으면 쓰는 법을 알리고 종료 코드 2로 끝낸다.
- 명령 실행에서는 오류 창을 띄우지 않는다.
- Windows: 실행 파일이 창 프로그램이라 cmd와 PowerShell은 끝나기를 기다리지 않는다.
  터미널에서는 `resources\bin\project-bootstrap.cmd`를 쓴다. 끝날 때까지 기다리고 출력과 종료 코드를 그대로 넘긴다.
  프로그램에서 출력 통로를 연결해 직접 실행하고 기다리는 경우(대부분의 에이전트 실행기)에는 exe를 바로 써도 된다.
- 개발 실행: `npm start`로 앱을 띄운 뒤 `npx electron . call <명령> ...`. 앱을 한 번도 띄우지 않았으면 묶음이 없어서 Electron의 오류 창에서 멈춘다.
- 한계: 화면이 없는 Linux(서버, 컨테이너)에서는 Electron이 켜지지 않으므로 쓸 수 없다. Linux에서는 아직 실행해 보지 못했다.

테스트:

```bash
npm run test:engine
```

## 5) 앱이 생성 데이터를 찾는 방법
생성 로직과 타입 · 애드온의 데이터는 앱 안에 들어 있고, 템플릿(`templates`)만 폴더에서 읽는다. 애드온의 원본은 `templates/addons` 아래에 있다.

- 개발 실행(`npm start`): 프로젝트 루트.
- 패키징된 앱: `resources` 폴더. `forge.config.mts`의 `extraResource`가 `templates`, `bin`을 넣는다.
- 환경 변수 `PROJECT_BOOTSTRAP_ENGINE_ROOT`로 폴더를 바꿀 수 있다. 개발 실행과 패키징된 앱이 모두 읽는다.
  그 폴더에 데이터 파일(`src/assets/text_data/json_data/project_types.json`, `addons.json`)도 있으면 앱에 묶인 데이터 대신 그것을 쓴다.
  템플릿과 데이터를 함께 바꾼 "엔진 사본"으로 실행해 보는 용도다.
- 값은 `src/core/config/RuntimeProfile.ts`의 `EngineProfile`, 환경 변수 읽기는 `src/core/infra/EngineOverride.ts`, 폴더 해석은 `src/core/infra/DesktopApp.ts`에 있다.
- 그 폴더에 템플릿(`templates/types`)이 없으면 화면 위쪽에 경고가 나오고 만들기가 막힌다. 명령은 "Template folder not found"로 알린다.
- 새 프로젝트의 기본 위치는 개발 실행에서 프로젝트 폴더의 상위 폴더, 패키징된 앱에서 사용자의 문서 폴더다.

배포:

- 내부에서 쓰는 도구라 묶은 폴더로 전달한다. `npm run package`로 만든 `out\project-bootstrap-win32-x64`를 통째로 넘긴다 (실행 파일만 떼어 주면 안 된다).
  받은 쪽은 아무 곳에나 두고 `project-bootstrap.exe`를 실행한다. 터미널 명령은 그 폴더의 `resources\bin\project-bootstrap.cmd`다. 새 버전은 폴더를 통째로 바꾼다.
- 묶을 때 폴더 맨 위에 `README.txt`를 놓는다. 폴더만 받은 사람이나 에이전트가 터미널 명령의 위치를 알 수 있게 하는 것이다.
  원본은 `assets/PACKAGE_README.txt`, 놓는 일은 `forge.config.mts`의 `postPackage`가 한다.
  내용은 묶은 폴더 기준의 경로(`resources\bin\...`)만 적는다. 저장소에서의 경로와 다르므로 저장소 맨 위에는 두지 않는다.
  명령의 이름과 인자는 옮겨 적지 않고 `call --list`에 맡긴다. 경로가 실제 구조와 어긋나면 테스트(`tests/package_readme.test.ts`)가 막는다.
- 설치 파일(`npm run make`)은 쓰지 않는다. 만들어서 설치와 제거까지는 해 보았지만, 설치 파일의 아이콘과 설치된 위치의 명령 경로는 손보지 않았다.
- 아이콘: 실행 파일의 아이콘은 정하지 않는다 (`forge.config.mts`에 `packagerConfig.icon`이 없다). 실행 파일, 창, 작업 표시줄에 Electron의 기본 아이콘이 나온다.
  `assets/icon.svg`, `assets/icon.ico`, `assets/icon.png`는 지금 쓰지 않는다.
- 서명은 하지 않는다. 인터넷으로 받은 폴더에서 처음 실행하면 Windows의 경고가 한 번 뜰 수 있다.
- macOS용 아이콘(`icns`)은 없다. Linux와 macOS에서는 묶어 보지 못했다.

## 6) 앱의 실행 흐름
```text
Section event
-> controller/BootstrapBasePanelActionMap (등록표. Controller가 묶어 Section에 건넨 Action만 부른다)
-> controller/actions/<영역>/*Action     (동사 하나. 필요한 매니저를 차례로 부르고, 결과를 UIStateEdit로 기록한다)
-> managers/process_bridge/ProcessBridgeRemote  (renderer. 대리 객체로 메인 프로세스의 매니저를 부른다)
-> preload.ts  contextBridge             (window.ProcessBridge. 호출 하나와 구독 하나뿐이다)
-> app/desktop/RegisterProcessBridge     (main. 등록된 매니저의 열어 둔 메서드로 넘긴다)
-> managers/process_bridge/generation_run_manager  (GenerationRunManager. 실행 하나를 관리)
-> managers/generation_manager           (GenerationManager.Run)
```

- process bridge의 파일(`preload.ts`, `app/desktop/RegisterProcessBridge.ts`, `core/infra/ProcessBridge*.ts`, `managers/process_bridge/ProcessBridge*.ts`)은 새 Electron 프로젝트의 시작 코드와 같은 것이다 (`tests/data_managers.test.ts`가 한 글자도 다르지 않은지 본다. 등록 목록은 뺀다).
- 명령 계통의 파일도 시작 코드와 같은 것이다: `main.ts`, `app/desktop/RegisterCommandChannel.ts` · `CommandMode.ts`, `core/config/CommandProfile.ts`, `core/infra/CommandChannel.ts` · `ScreenOperator.ts`, `managers/command/`의 바탕 파일 넷과 `ScreenCommandManager`. 같은 테스트가 본다 (`main.ts`는 `tests/electron_desktop_builder.test.ts`).
- 입구의 파일 가운데 시작 코드와 다른 것은 `app/desktop/CreateMainWindow.ts` 하나다. 창의 제목과 크기는 창을 만들 때만 줄 수 있는 값이다. 제목 표시줄은 창의 기본 것을 쓴다. 라이트 테마 고정과 기본 메뉴 없애기(앱 전체에 거는 Electron 호출), 개발 실행의 F12도 여기서 한다. 시작할 때 한 번 해야 하는데, 매니저는 화면이나 명령이 부를 때에야 돌기 때문이다.
- 앱이 꺼질 때 실행 중인 생성과 설치를 멈추는 일은 입구가 아니라 매니저가 건다. `GenerationRunManager`와 `ToolReadinessManager`가 처음 실행할 때 `core/infra/DesktopApp.ts`의 `OnBeforeAppQuit`으로 자기 취소를 걸어 둔다.
- 화면이 부를 수 있는 것은 `ProcessBridgeManagerMap.ts`에 올린 매니저의 `Exposed`에 적힌 메서드뿐이다. 주고받는 자료형은 그 매니저의 Types 파일에, 이벤트 이름은 `define/ProcessBridgeEventTypes.ts`에 있다.
- 화면 쪽은 `core/infra`를 가져오지 않는다. Action이 `RemoteManagerOf`(`ProcessBridgeRemote.ts`)로 부르고, 구독 Controller가 `SubscribeRemoteEvent`로 듣는다.
- renderer는 구조화된 요청(`BootstrapRequest`)만 보낸다. 외부 명령은 main의 매니저가 조립하고, shell을 거치지 않는다.
- main은 `RunEvent`를 세 종류로 보낸다: 로그 줄(`line`), 단계 시작/끝(`step`), 종료(`exit`). ANSI 색 코드는 지운다.
- 실행은 한 번에 하나만 허용한다.
- 취소는 Windows에서 `taskkill /T /F`로 하위 프로세스(npm, flutter)까지 끝낸다.
- Manager의 이벤트는 구독 Controller `BootstrapBasePanelSubscriptionController.ts`가 듣는다 (생성의 진행 상황, 도구 설치의 진행 상황). 메인 Controller가 부르고, 받은 이벤트는 메인 Controller가 묶은 Action(`RecordRunEventAction`, `RecordToolEventAction`)에 넘기고, 이어서 화면의 표시 칸을 정하는 Action(`ShowRunStateAction`, `CheckSetupAction`)을 부른다.
- 메인 Controller는 상태와 Action을 관장한다. 상태를 보관하고(정의는 `controller/state/`), 바꾸는 길을 UIStateEdit(`BootstrapBasePanelUIState.ts`. setter는 받은 값을 기록하기만 한다)로 내놓고, 등록표(`BootstrapBasePanelActionMap.ts`)의 Action을 묶어 Section에 건넨다. 매니저는 부르지 않고 계산하지 않는다.
  화면에 보일 값(버튼의 켜짐, 칸 아래 안내, 명령 미리보기, 도구 안내, 실행 머리말과 진행 표시)은 `CheckSetupAction`과 `ShowRunStateAction`이 계산해서 각 Section의 상태에 기록하고, Section은 root가 건넨 자기 상태를 그대로 그린다.
  값을 바꾼 곳(Section의 처리 함수, Controller, 구독 Controller)이 이어서 그 둘을 부른다.
  만들기 전의 확인(도구, 폴더, 기존 폴더면 확인 창)은 `PrepareCreateAction`에, 미리 실행 전의 확인(폴더)은 `PrepareDryRunAction`에 있다. 실행은 `StartGenerationAction`이 시작한다.
  만들기 버튼 둘과 미리 실행 버튼, 다시 시도의 처리 함수, root의 Ctrl+Enter가 확인 Action의 결과를 보고 이어서 `StartGenerationAction`을 부른다. Action은 다른 Action을 부르지 않는다.
  실행을 마친 화면의 만들기와 다시 시도는 확인에서 막히면 설정 화면으로 돌아가서(`ReturnToSetupAction`) 그 안내를 보인다.
  확인 창은 Action이 화면 요청(`BootstrapBasePanelScreen`)으로 띄우고 답을 기다린다. 도구 상태 창은 `OpenToolStatusAction`이 연다. layered stack은 Panel 상태의 칸이다.
  Section 단위 하위 Controller는 두지 않는다. Action의 상위 클래스와 묶는 도구는 `src/panels/Action.ts`에 있고, 새 프로젝트의 시작 코드와 같은 것이다.

## 7) 화면이 부르는 매니저의 메서드
| 메서드 또는 이벤트 | 역할 |
| --- | --- |
| `CatalogManager.Load` | 타입과 애드온 목록을 준다. 템플릿 폴더를 찾지 못하면 엔진을 찾지 못한 것으로 알린다 |
| `DesktopShellManager.SelectDirectory` | OS 폴더 선택 창 |
| `DesktopShellManager.CheckProjectRoot` | 같은 이름의 폴더가 이미 있는지 |
| `GenerationRunManager.Start` / `Cancel` | 생성 시작과 중단. `Start`는 요청의 모양이 틀리면 시작하지 않는다 |
| 이벤트 `GenerationRunEventName` | 로그 줄, 단계, 종료 (`RunEvent`) |
| `DesktopShellManager.RevealPath` | 탐색기에서 폴더 열기. 있는 폴더일 때만 연다 |
| `DesktopShellManager.CopyText` | 클립보드 복사 |
| `ToolReadinessManager.Prepare` | 도구를 미리 찾아 둔다. 화면이 열릴 때 한 번 부른다 |
| `ToolReadinessManager.Check` | 지금 설정에 필요한데 준비되지 않은 도구 목록. 찾아 둔 것으로 판단만 한다 |
| `ToolReadinessManager.Recheck` | 이 PC에서 도구를 다시 찾은 뒤의 같은 목록. 다시 확인 버튼이 부른다 |
| `ToolReadinessManager.Install` | 준비되지 않은 도구를 차례로 설치하고 결과를 돌려준다 |
| 이벤트 `ToolInstallEventName` | 설치 진행 (다음 도구 시작, 출력 한 줄, 진행률. `ToolEvent`) |
| `ToolReadinessManager.OpenDownload` | 도구의 공식 설치 안내 페이지 열기. 주소는 main이 도구 Id로 정한다 |
| `ToolReadinessManager.Inspect` | 도구를 다시 찾은 뒤에, 도구마다 지금 모습(상태, 버전, 위치, 이 앱이 설치했는지)을 돌려준다. 도구 상태 창이 쓴다 |
| `ToolReadinessManager.Reset` | 이 앱이 설치해 둔 도구 하나를 지운다. 설치하는 중이면 지우지 않는다 |

## 7-1) 도구 점검과 설치
```text
ToolNoticeSection (화면 아래 안내)
-> CheckToolsAction / InstallToolsAction / OpenToolDownloadAction   (화면이 열릴 때는 PrepareSetupAction이 도구를 미리 찾게 한다)
-> managers/process_bridge/tool_readiness_manager  (ToolReadinessManager: 화면에서 온 값 확인, 결과를 화면의 모양으로, 설치 진행 이벤트)
-> managers/tool_install_manager                   (ToolInstallManager: 어떤 타입에 어떤 도구가 필요한지, 단계를 부르는 순서)
-> managers/tool_install_manager/tools             (도구 하나가 클래스 하나: 무엇을 찾고, 어떻게 판단하고, 어떻게 설치하는지)

아래 버튼 줄의 "도구 상태" (ActionDockSection)
-> OpenToolStatusAction                            (도구 상태 창이 떠 있지 않으면 layered stack에 올린다)
-> panels/layered/ToolStatusLayeredPanel           (InspectToolsAction, ResetToolAction. 다시 확인 버튼은 안내를 지운 뒤 InspectToolsAction을 부른다. 지우기 전의 확인은 BasePanel의 ConfirmToolResetAction이 띄운다)
-> managers/process_bridge/tool_readiness_manager  (Inspect, Reset)
-> managers/tool_install_manager                   (InspectTools, ResetTool)
```

- 도구 상태 창은 만들 프로젝트와 무관하게 도구 셋의 지금 모습을 한 줄씩 보여 준다: 이름, 실제로 잡힌 위치, 오른쪽에 버전(준비되지 않았으면 없음, 응답 없음, PATH에 없음).
  상태는 아이콘의 색과 그 한 마디로만 알린다. 요약, 배지, 안내 문장은 두지 않는다 (2026-10-17, 같은 말을 여러 번 하던 것을 줄였다).
  이 앱이 `develop` 아래에 설치해 둔 도구에만 지우기 버튼이 있다. 누르면 확인 창(`ConfirmLayeredPanel`)에 "<도구> 지우기", 지울 폴더, PATH에서 뺄 항목을 보여 주고, 확인하면 지운다.
  확인 창은 바깥 클릭이나 Esc로 닫히지 않는다. 지운 뒤에는 도구 안내가 지금 설정으로 다시 판단한다.

- 도구에 대한 것은 `managers/tool_install_manager` 한 폴더에 모여 있다. 명령(`BootstrapTaskManager`)과 만들기 직전의 확인(`GenerationManager.EnsureToolsReady`)도 같은 Manager를 부른다.
- 도구 하나가 클래스 하나다. 상위 클래스 `RequiredTool` 아래에 `NodeJs`, `Flutter`, `Git`이 있고, 층은 이 둘뿐이다.
  - 확인 명령, 이 프로그램이 설치하는 곳, 다른 방법으로 설치했을 때 흔히 놓이는 곳, 최소 버전, 설치 안내 주소, 받아 오는 주소처럼 한 도구에 대한 사실은 그 도구의 클래스에 필드로 적는다.
    실행하거나 받는 것마다 바로 위에 원형 주석(`// > `)을 단다. 생성 클래스와 같은 규칙이다.
  - 모든 도구가 같은 일곱 단계를 거친다: 1 찾기(`Find`), 2 판정(`Judge`), 3 설치 가능 여부(`GetInstallBlockReason`), 4 설치 실행(`Install`), 5 다시 점검(`Verify`), 6 직접 설치 안내(`DescribeGuide`), 7 지우기(`Uninstall`).
    도구의 클래스는 일곱 단계를 모두 적는다. 상위의 기본 동작과 다를 것이 없는 단계는 `super`만 부른다. 그래서 어느 도구의 파일을 열어도 같은 일곱 칸이 같은 순서로 있다.
  - 1과 5는 이 PC를 들여다보고, 2와 3은 1에서 알아낸 것으로 판단만 하고, 4와 7은 이 PC를 바꾼다. 2와 3은 이 PC를 들여다보지 않는다.
  - 7(지우기)은 프로젝트를 만드는 흐름에서는 부르지 않는다. 도구 상태 창과 명령(`Tool.Reset`)만 부른다.
    이 앱이 설치해 둔 것(설치 폴더에 그 도구의 파일 `InstalledFile`이 있는 것)만 지운다: 그 폴더와, 사용자 PATH의 그 항목.
    먼저 그 폴더 아래의 실행 파일로 돌고 있는 프로그램이 있는지 보고 (`core/infra/WindowsProcesses.ts`), 있으면 그 이름과 번호를 알리며 아무것도 바꾸지 않고 멈춘다.
    Windows는 실행 중인 exe가 든 폴더도 이름을 바꿔 주기 때문에, 옮겨 보는 것으로는 알 수 없다 (2026-10-17 확인. Scoop과 nvm-windows도 실행 파일의 경로로 본다).
    이 확인은 실행 파일만 본다. 그래서 마지막 판단은 실제로 옮겨 본 결과다: 폴더를 옆 이름으로 옮기고, 옮겨지지 않으면 아무것도 바꾸지 않고 멈춘다. PATH를 고치지 못하면 폴더를 되돌려 놓는다.
  - 상태 보기(`Inspect`)는 단계가 아니라 1에서 알아낸 것과 설치 폴더로 지금 모습을 만드는 조회다. 판정과 달리 만들 프로젝트와 무관하다.
  - 도구가 이번 설정에 필요한지도 그 도구가 안다 (`IsNeeded`): Node.js와 Flutter는 프레임워크 초기화를 켰을 때, Git은 Git 저장소를 만들 때.
    Flutter는 Git을 함께 필요로 한다 (`DependsOn`). `flutter create`가 내부에서 Git을 쓰기 때문이다.
  - 설치는 도구의 4번 칸에 순서대로 적혀 있다: 공식 목록 받기, 버전 고르기, 받기, SHA-256 확인, 풀기, 설치 자리에 놓기, 사용자 PATH 등록.
    받기, 확인, 풀기처럼 한 가지 일은 상위 클래스의 `protected` 메서드가 하고 하나씩 알린다. 무엇을 어떤 순서로 하는지는 도구의 칸에만 있다.
    인터넷에서 받는 일은 `core/infra/WebDownload.ts`가 한다. 어디서 무엇을 받을지는 모른다.
  - 도구 쪽은 문장을 만들지 않는다. 판정의 까닭, 자동으로 설치할 수 없는 까닭, 설치와 지우기의 진행, 멈춘 까닭, 직접 설치 안내를 값으로 알린다
    (`src/define/MessageTypes.ts`의 `ToolMessage`: `Key`로 종류를 가르고 나머지 칸에 그 값을 담는다).
    화면은 Action이 `core/localization/Strings.ts`의 한국어 표로, 명령은 `BootstrapTaskManager`가 `BootstrapTaskStrings.ts`의 영어 표로 글로 바꾼다 (`core/localization/MessageTable.ts`).
    앱이나 터미널을 다시 열라는 말처럼 쪽마다 다른 말은 그 쪽의 표에만 있다. `Key`를 더하면 두 표에도 더한다. 빠뜨리면 타입 검사가 알린다.
    외부 명령이 낸 줄은 받은 그대로 넘긴다 (`Output`). 설치 실패의 상세 원인(`Detail`)은 아래에서 올라온 오류의 말 그대로다.
- `ToolInstallManager`는 도구의 원본을 표(Map) 하나에 도구마다 하나씩 들고, 프로젝트 타입마다 그 타입에 필요한 도구의 표를 하나씩 둔다.
  타입의 표는 새 객체를 만들지 않고 원본을 가리킨다. 그래서 한 도구에 대해 알아낸 것(어디서 찾았는지, 버전)을 모든 타입이 같이 쓴다.
  타입을 늘릴 때는 표(필드)를 하나 더하고, 생성자에 그 타입의 도구를 적고, 타입 이름으로 표를 고르는 `FindToolTable`과 표를 모두 도는 `PutTool`에도 그 표를 더한다.
  빠뜨리면 그 타입의 도구 확인이 예외로 끝난다. 타입의 데이터에 있는 모든 타입에 표가 있는지는 검사가 본다 (`tests/tool_install_manager.test.ts`).
  도구를 늘릴 때는 클래스를 만들고 원본에 한 줄을 더한다.
- 부르는 때는 셋이다.
  - 초기화(`Initialize`): 한 번. 도구를 전부 찾아서 도구마다 적어 두고(`CheckTools`), Node.js의 요구 범위를 물어 둔다.
    화면은 열릴 때 이것을 시킨다 (`PrepareSetupAction`). 명령으로 쓸 때는 처음 확인할 때 한다.
  - 판단(`JudgeTools`): 타입이나 설정을 고를 때. 적어 둔 것으로 판정만 한다. 이 PC를 다시 들여다보지 않으므로 바로 끝난다.
  - 설치(`InstallTools`): 사용자가 설치를 시켰을 때. 도구 하나를 설치하고, 다시 점검하고, 안 되면 안내까지 끝낸 뒤에 다음 도구로 간다.
    한 도구의 설치가 실패로 끝나도 거기서 멈추지 않고 남은 도구를 설치한다. 성공인지는 설치가 성공이라고 했는지가 아니라 다시 점검한 결과로 정한다.
    사용자가 취소했을 때만 남은 도구로 넘어가지 않는다. 설치는 한 번에 하나만 돈다.
- 설치와 지우기는 이 PC에서 한 번에 하나만 한다. 화면과 명령(에이전트)이 따로 돌 수 있어서, `ToolInstallManager`가 프로세스 사이의 잠금 하나를 잡고 한다 (`core/infra/CrossProcessLock.ts`).
  잠금은 이름 붙은 파이프를 listen하는 것이다. 같은 이름은 한 프로세스만 listen할 수 있고, 앱이 강제로 꺼져도 OS가 풀어 준다. 잡혀 있으면 기다리지 않고 `ToolsBusy`로 멈춘다.
  화면 안에서 설치와 지우기가 겹치지 않게 하는 것은 그 전에 `ToolReadinessManager`가 막는다.
  같은 프로세스의 맞추기(아래)가 잠금을 잡고 있으면 남의 작업으로 보지 않고 그것이 끝나기를 기다린다. 다시 확인을 누르고 바로 설치를 누른 경우다.
- 찾기 전에 맞추기를 한다 (`ToolInstallManager.CheckTools` → 도구마다 `RequiredTool.Reconcile`). 설치나 지우기가 중간에 끊겨도(창 닫기, 강제 종료, 정전) 다음 실행에 원래대로 돌아오게 하려는 것이다.
  Scoop의 `reset`과 같은 생각이다: 몇 번을 돌려도 결과가 같다.
  - 그 도구의 남은 임시 폴더(설치의 `.<Id>-install-*`, 지우기의 `.<Id>-remove-*`)를 지운다. 쓰는 중이라 지우지 못하면 그대로 두고 다음에 다시 해 본다.
    새것으로 바꾸다가 끊긴 설치의 임시 폴더에는 이전 설치(`previous`)가 들어 있다. 설치 자리가 비어 있으면 그것을 제자리로 되돌린 뒤에 지운다.
    설치가 끝날 때 임시 폴더를 지우는 것도 같다 (되돌리기가 실패했을 때). 되돌리지 못하면 지우지 않는다.
  - 이 프로그램이 설치해 둔 것이 있는데 이 프로세스의 PATH에 그 폴더가 없으면 사용자 PATH에 넣고, 없는데 PATH에 남아 있으면 뺀다 (지우다가 끊긴 경우).
  - 이 프로세스의 PATH로 먼저 보므로, 맞출 것이 없으면 PowerShell을 띄우지 않는다. 다른 방법으로 설치한 것은 건드리지 않는다.
  - 잠금이 잡혀 있으면(다른 곳이 설치하거나 지우는 중이면) 하지 않는다. 그 임시 폴더는 지금 쓰이는 중이다. 맞추기가 실패해도 찾기는 한다. 무엇을 맞췄는지는 따로 알리지 않는다.
  - 도구마다 다를 것이 없어서 단계가 아니고, 도구의 클래스는 이 칸을 적지 않는다. 흉내 도구(`SimulatedTool`)는 이 PC를 건드리지 않는다.
  - 테스트는 맞추기를 끈다 (`UseReconcile(false)`, `tests/EngineTestSupport.ts`). 이 PC의 develop 폴더와 사용자 PATH를 건드리지 않게 하려는 것이다.
- 화면에서 설치나 지우기를 하는 중에 앱을 끄면(창을 닫으면) 끄기를 미룬다 (`ToolReadinessManager.HookQuit`, `core/infra/DesktopApp.ts`의 `DelayAppQuitWhileBusy`).
  설치는 취소하고(띄운 명령도 끝낸다) 임시 폴더를 치운 뒤에, 지우기는 몇 초짜리라 끝까지 한 뒤에 끈다. 창은 먼저 닫히고 프로세스만 그동안 남는다.
  명령 통로로 넘어온 명령(에이전트)이 시킨 설치와 지우기도 기다린다 (`ToolInstallManager.IsWorking`). 그것은 취소하지 않고 끝까지 한다. 이 끄기 막기는 화면이 열릴 때 건다.
  받는 중의 취소는 받은 조각마다 본다. 공식 목록을 받는 요청(`FetchJson`, `FetchText`)에는 아직 취소와 제한 시간이 없다.
  명령(CLI)은 Ctrl+C를 받으면 실행 중인 명령을 취소하고 정리까지 한 뒤에 끝난다 (`BootstrapTaskManager`). 강제 종료와 정전은 막을 수 없어서 다음 맞추기가 치운다.
- 화면에서 도구 확인은 설정을 바꾼 처리 함수가 직접 시킨다 (`TypePickerSection`, `OptionsSection`).
  설정을 바꾸는 것(타입은 쓸 수 없는 추가 기능을 함께 끄는 `PickTypeAction`, 나머지는 setter `SetInitFramework`, `SetGit`, `SetAddon`)을 부른 뒤 그 자리에서 `CheckToolsAction`을, 이어서 `CheckSetupAction`을 부른다. Manager로 가는 것은 `CheckToolsAction`이다.
  값이 바뀐 것을 지켜보다가 확인을 시작하지 않는다. 버튼의 처리에서 Manager까지 한 줄로 이어지게 하려는 것이다.
  확인에 영향을 주는 입력을 새로 만들면, 그 입력의 처리 함수도 같은 길로 `CheckToolsAction`을 부른다.
- 도구를 다시 찾는 때는 정해져 있다 (`RefreshTools`): 사용자가 다시 확인을 눌렀을 때, 실행 화면에서 설정 화면으로 돌아왔을 때, 명령으로 확인이나 설치를 시켰을 때, 프로젝트를 만들기 직전.
  앱을 켜 둔 채로 사용자가 직접 설치했을 수 있기 때문이다. 설치한 도구는 그 자리에서 다시 점검하므로 따로 다시 찾지 않는다.
  설치하는 동안 사용자가 다른 타입을 골라도 막지 않는다. 타입을 고르는 것은 적어 둔 것을 읽는 일이라 설치와 부딪치지 않는다.
- 필요한 도구는 타입, 프레임워크 초기화, Git 설정으로 정해진다. 프레임워크 초기화와 Git을 모두 끄면 필요한 도구가 없다.
- GitHub CLI(`gh`)는 이 앱이 확인하지도 설치하지도 않는다 (2026-10-16에 뺐다). 만드는 데는 쓰지 않고, 만든 프로젝트를 GitHub에 올릴 때만 쓰기 때문이다.
  올릴 때 에이전트가 새 프로젝트의 문서(`GIT_REMOTE_WORKFLOW_V1.md`)를 따라 있는지 확인하고, 없으면 사용자에게 알리고 동의를 받아 설치하고, 로그인한다.
- 찾기는 터미널에서 치는 확인 명령을 실제로 실행해 본다 (`node --version`, `npm --version`, `npx --version`, `git --version`, `flutter --version`).
  PATH에서 찾아 실행하고, 도구의 확인 명령이 모두 답해야 있는 것으로 본다. 파일이 있는지만 보지 않는다. 설치가 깨져 있으면 여기서 드러난다.
  명령을 기다리는 동안 메인 프로세스를 멈추지 않고, 도구 셋을 한꺼번에 찾는다.
  못 찾은 도구가 있으면 레지스트리의 PATH를 다시 읽고 그 도구만 다시 찾는다 (`core/infra/WindowsUserPath.ts`). 앱을 켠 뒤에 설치한 도구도 앱을 다시 열지 않고 찾을 수 있다.
  그래도 PATH에 없으면 설치돼 있을 만한 폴더(이 프로그램이 설치하는 곳, 공식 설치 프로그램이 놓는 곳)에 실행 파일이 있는지만 본다.
  거기서 찾은 것은 쓰지 않고 "설치돼 있지만 PATH에 없음"으로 알리기만 한다. 터미널에서는 그 명령이 안 되기 때문이다.
  찾기는 이 PC의 PATH를 고치지 않는다. 찾기 전의 맞추기만, 이 프로그램이 설치해 둔 자리의 PATH를 맞춘다 (위).
  준비되지 않은 까닭은 넷으로 가린다: 명령을 찾지 못함, 명령이 응답하지 않음(실패로 끝나거나 답이 늦음), 설치돼 있지만 PATH에 없음, 버전이 낮음(버전을 읽지 못한 경우 포함).
- 설치 방법: 모두 공식 배포처에서 직접 받고, SHA-256이 맞을 때만 `%USERPROFILE%\develop` 아래에 풀고 사용자 PATH에 등록한다. 관리자 권한이 필요 없다.
  - Node.js: `nodejs.org/dist/index.json`에서 만들 프로젝트의 요구 범위에 맞는 가장 새 LTS를 골라 `node-<버전>-win-x64.zip`을 받는다. SHA-256은 같은 곳의 `SHASUMS256.txt`. `develop\nodejs`에 둔다.
    npm 전역 설치(`npm install -g`)의 자리는 공식 설치 프로그램(MSI)과 같게 `%APPDATA%\npm`으로 둔다: 놓기 전에 `node_modules\npm\npmrc`에 `prefix=${APPDATA}\npm`을 쓰고, 그 폴더를 사용자 PATH에 넣는다.
    zip에는 이 설정 파일이 없어서, 그대로 두면 전역 설치가 `develop\nodejs` 안에 들어가 Node.js를 바꾸거나 지울 때 같이 사라진다 (2026-10-17 샌드박스에서 확인. MSI의 값도 그때 MSI를 풀어 읽었다).
    Node.js를 지워도 `%APPDATA%\npm`과 PATH의 그 항목은 남긴다. 사용자가 설치한 패키지이고, 다시 설치하면 그대로 쓴다.
  - Git: GitHub 릴리스(`git-for-windows/git`)의 PortableGit(`PortableGit-<버전>-64-bit.7z.exe`). 스스로 풀리는 파일이라 그 파일에 풀게 한다 (Windows의 tar로는 풀리지 않는다).
    그 파일은 풀고 나서 `post-install.bat`을 스스로 돌린다. 스크립트는 끝에서 자기 파일을 지우므로, 남아 있으면 끝나지 않은 것으로 보고 멈춘다.
    `develop\git`에 두고 PATH에는 `cmd`를 넣는다.
  - Flutter: 공식 릴리스 목록에서 최신 stable. `develop\flutter`에 두고 PATH에는 `bin`을 넣는다. 받은 뒤 `flutter --version`을 한 번 실행해 Dart SDK를 준비해 둔다.
  - 이 프로그램이 설치하지 않은 것은 바꾸지 않는다. 응답하지 않는 설치 위에 또 설치하지 않고, 다른 설치의 PATH를 대신 고치지 않고, 낮은 버전을 대신 올리지 않는다.
    그때는 설치 버튼 대신 이유를 알린다 (`GetInstallBlockReason`). 이 프로그램이 `develop` 아래에 설치한 것은 새것으로 바꾼다.
    바꾸기 전에 지우기와 같은 확인을 한다. 그 폴더의 프로그램이 돌고 있으면 받기 전에 멈추고, 받는 동안 실행했을 수 있어 옮기기 바로 전에 한 번 더 본다.
    Flutter SDK만은 1GB가 넘어서, 그 자리에 있는데 PATH에서만 빠졌으면 다시 받지 않고 PATH에만 다시 등록한다.
  - 설치할 자리에 다른 파일이 있으면 받기 전에 멈춘다.
- 사용자 PATH는 레지스트리(`HKCU\Environment`의 `Path`)를 PowerShell로 읽고 고친다 (`core/infra/WindowsPowerShell.ts`, `core/infra/WindowsUserPath.ts`). 따로 받는 것이 없어 종속성이 늘지 않는다.
  PowerShell은 끝나기를 기다리는 방식으로만 부른다. 엔진의 코드는 외부 프로그램을 동기로 실행하지 않는다 (`tests/process_runner.test.ts`가 본다).
  창이 있는 메인 프로세스에서 동기로 부른 PowerShell이 끝났는데도 돌아오지 않아 앱이 멈춘 적이 있다 (2026-10-17 Windows Sandbox). 큰 폴더를 지울 때도 기다리는 방식으로 지운다.
  같은 항목인지는 `%변수%`를 펼치고, 감싼 따옴표와 끝의 `\`를 떼고, 대소문자를 가리지 않고 본다. 값의 종류(REG_SZ / REG_EXPAND_SZ)와 다른 항목의 `%변수%` 표기는 그대로 둔다.
  값이 문자열이 아니면 고치지 않고 실패로 알린다.
  - Flutter 타입의 표는 Git을 Flutter SDK보다 앞에 둔다. 표의 순서가 설치하는 순서이고, Flutter SDK를 처음 실행할 때 Git을 쓸 수 있어야 하기 때문이다.
- Windows가 아니면 자동 설치를 하지 않고, 공식 설치 안내를 여는 버튼과 다시 확인 버튼만 보여준다.
- Git 사용자 정보: 첫 커밋의 작성자는 각자의 Git 설정에서 온다. 점검 항목이 아니고, 없다고 만들기를 멈추지 않는다.
  사용자 정보가 없는 PC에서는(`git var GIT_AUTHOR_IDENT`, `GIT_COMMITTER_IDENT`가 실패) 첫 커밋을 만들기 직전에 새 프로젝트의 저장소 설정에만
  임시 작성자(`RuntimeProfile.ts`의 `GitFallbackIdentity`)를 넣는다 (`ProjectBuilder.InitRepository`). 이 PC의 Git 설정은 건드리지 않는다.
  임시 작성자를 썼다는 것은 실행 로그에 한 줄로 남는다. 올리기 전에 작성자를 확인하는 일은 새 프로젝트의 `GIT_REMOTE_WORKFLOW_V1.md`에 있다.
- 명령 실행에서는 확인, 설치, 만들기가 따로다.
  - `Tool.Check`: 확인만 한다. 준비되지 않은 도구가 있어도 명령은 성공이고, 답의 `IsReady`와 `Tools`가 알려 준다.
  - `Tool.Install`: 화면의 설치 버튼과 같은 일을 한다. `Tool.Check`와 같은 인자를 받아, 그 설정에 필요한데 없는 도구만 차례로 설치하고
    끝난 뒤의 상태를 다시 보여준다. 준비된 도구는 건드리지 않는다. 한 도구의 설치가 실패해도 남은 도구는 설치한다.
    자동 설치를 할 수 없는 곳(Windows가 아니거나, 이 프로그램이 설치하지 않은 것을 바꿔야 함)에서는 설치 안내 주소와 그 이유를 보여준다. 끝난 뒤에도 준비되지 않은 도구가 있으면 실패다.
  - `Project.Create`: 확인하고, 다 있으면 만든다. 설치하지는 않는다. 도구가 없으면 원인과 다운로드 주소를 내보내고 아무것도 만들지 않은 채 실패로 끝난다.
  - `Project.Preview`: 만들지 않으므로 도구를 확인하지 않는다. 도구가 준비됐는지는 `Tool.Check`로 본다.
  - `Tool.Status`: 화면의 도구 상태 창과 같은 것을 보여 준다. 타입과 무관하다.
  - `Tool.Reset --Tool=<도구>`: 화면의 지우기와 같은 일을 한다. 이 앱이 설치해 둔 것이 없으면 실패다. 이 PC를 바꾸므로 사용자에게 확인한 뒤에 쓴다.
  - `Tool.Check`와 `Project.Create`는 없는 도구 가운데 자동으로 설치할 수 있는 것이 있으면 같은 설정의 설치 명령을 한 줄로 알려준다 (`Install: project-bootstrap call Tool.Install …`). `Tool.Check`는 답의 `InstallCommand`에도 담는다.
    에이전트가 출력만 따라가도 확인 → 설치 → 만들기로 이어지게 하려는 것이다. 설치는 PC를 바꾸는 일이므로 사용자에게 알리고 한다.
- 실제 설치 없이 화면을 확인하려면 개발 실행에서 환경 변수 `PROJECT_BOOTSTRAP_SIMULATE_MISSING_TOOLS`를 쓴다.
  예: `flutter,git`(설치 성공), `node:fail`(설치 실패), `git:manual`(자동 설치 불가). 패키징된 앱은 이 값을 읽지 않는다.
  흉내는 진짜 도구의 자리에 흉내 도구(`tools/SimulatedTool.ts`)를 바꿔 끼우는 것이다 (`ToolInstallManager.ReplaceTool`). 화면이 처음 도구를 확인할 때 건다.
  테스트도 같은 방법으로 "없는 도구"와 "있는 도구"를 만든다. PATH나 환경 변수를 고쳐서 이 PC를 속이지 않는다.

## 8) 출처와 이전 기록
- 설정, 애드온, 템플릿은 2026-10-03에 `../project_bootstrap/`(밑줄, 예전 저장소)에서 복사했다.
  그 저장소의 `AgentWorks/`에는 저장소 자신의 작업 문서가 섞여 있어서, 템플릿으로 등록된 파일만 `templates/`로 옮겼다.
- 생성 로직은 예전 저장소의 `scripts/bootstrap.py`를 같은 날 TypeScript 매니저로 옮긴 것이다.
  옮긴 뒤 6가지 조합(웹 앱, 웹 앱+애드온 2종, 브라우저 확장+Supabase, Electron+Supabase, Flutter 데스크톱, Flutter 모바일)을
  두 엔진으로 각각 만들어 결과 파일을 비교했고, 프레임워크 초기화와 Git을 켠 경우까지 내용이 같았다.
  다른 것은 생성 폴더의 절대 경로가 찍히는 Flutter iOS 생성 파일 3개뿐이다.
- 이후 수정은 이 프로젝트에서 한다. 예전 저장소는 이 앱의 동작에 필요하지 않다.
- 옮기지 않은 것: Tkinter 런처(`tkinter_launcher/`), `launch_bootstrap.bat`, 예전 사용 문서(`docs/`), 예전 저장소의 작업 문서와 기획.

## 9) 알려진 과제
- 이 프로젝트 자신의 도구 구성은 지금 만들어지는 데스크톱 앱 프로젝트와 같은 세대다 (2026-10-12에 맞췄다): Forge의 큰 버전, TypeScript와 React의 큰 버전, 린트 도구(oxlint)와 그 설정, `tsconfig.json`.
  새 프로젝트와 다른 곳은 이 도구에만 필요한 것뿐이다: 묶을 때 넣는 `templates`와 `bin`, 안내 파일을 놓는 `postPackage`, 글꼴(woff2) 규칙, 테스트 스크립트.
  - `@vercel/webpack-asset-relocator-loader`는 `package.json`에 정확한 버전으로 적어 둔다. Forge의 webpack 플러그인이 이 loader가 넣는 코드를 고쳐 쓰는데, 새 판에서는 그 자리를 찾지 못해 화면 쪽 묶음에 `__dirname`이 그대로 남는다
    (창이 빈 채로 뜨고 콘솔에 `__dirname is not defined`가 나온다). Forge의 템플릿은 이 패키지를 `^`로 적지만 만들 때의 잠금 파일이 맞는 판을 붙들고 있다. 잠금 파일 없이 다시 설치하면 새 판이 들어온다. 새 프로젝트에서는 만들 때 깔린 판으로 고정해 적는다 (`ElectronDesktop.PostProcess`).
  - Electron은 실행 파일을 설치할 때가 아니라 처음 쓸 때 내려받는다. 테스트 파일 여럿이 동시에 처음 쓰면 서로 부딪히므로, 테스트 스크립트가 먼저 한 번 받게 한다 (`pretest:engine`).
  생성되는 프로젝트의 `@/` 경로 문제는 고쳤다. 이 프로젝트는 같은 것을 직접 고쳐서 쓰고 있다.
- 도구 자동 설치와 지우기는 2026-10-17에 도구가 없는 Windows Sandbox에서 make로 만든 설치본(Setup.exe)으로 끝까지 확인했다.
  세 도구의 실제 설치(CLI와 화면의 설치 버튼), 탐색기에서 연 터미널이 새 PATH를 보는 것, npm 전역 설치의 자리, 화면과 CLI의 지우기,
  쓰는 중인 도구, 지우거나 받다가 강제로 끝낸 뒤의 맞추기, 화면과 CLI가 동시에 할 때, 설치나 지우기 중에 창을 닫을 때를 보았다.
  같은 검사를 `qa/sandbox`에 두었다 (`npm run qa:sandbox`). 도구의 설치와 지우기를 고치면 이것으로 다시 본다.
  그 전(2026-10-15)에는 설치 폴더만 임시 폴더로 바꿔 받기와 풀기를 돌렸을 뿐이라, Git 마무리 스크립트, 동기 PowerShell, 쓰는 중 판정의 잘못된 가정이 드러나지 않았다.
  설치 자리의 경로가 아주 길면 PortableGit이 풀리지 않는다. PortableGit 안의 가장 깊은 경로가 87자라, `%USERPROFILE%\develop` 아래라면 보통은 여유가 있다.
- Linux에서는 자동 설치가 없고 안내만 한다. Linux에서 앱을 실행해 본 적은 없다.
- Flutter 프로젝트 이름은 Dart 패키지 이름의 꼴(소문자, 숫자, 밑줄)만 미리 검사한다 (`ProjectNameRuleManager`). 예약어처럼 그 밖의 규칙은 `flutter create`가 거절하면 그 단계에서 멈춘다.
