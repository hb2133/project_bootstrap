# Add-on Template Architecture V1

## 1) 목적

프로젝트 타입별 기본 스캐폴드 위에 외부 서비스 연동 준비물을 선택적으로 합성한다.
애드온은 복수 선택할 수 있으며, 실제 원격 서비스 구성이나 프로젝트별 도메인 설계를 대신하지 않는다.

## 2) 저장 구조

```text
templates/addons/
└─ <addon_id>/
   ├─ README.md
   ├─ docs/                        # 모든 타입이 함께 쓰는 매뉴얼 원본
   └─ profiles/
      └─ <project_type>/
         ├─ scaffold/              # 생성 프로젝트 루트 기준 상대 경로
         └─ docs/                  # 선택 시 함께 복사할 매뉴얼 원본
```

애드온은 `templates/` 아래에 타입별 폴더(`types/`), 공용 폴더(`common/`)와 나란히 둔다. 새 프로젝트로 복사되는 것을 한곳에 모으기 위해서다.
타입 폴더와 공용 폴더는 항상 통째로 복사하고, 애드온은 고른 것만 애드온 데이터에 적힌 대로 복사한다.

플랫폼 초기 코드는 서로 import하는 공용 템플릿으로 묶지 않는다. Node.js, WXT, Electron처럼
개념이 유사해도 각 프로필은 독립된 복사 원본을 가진다.

## 3) 설정 계약

`src/assets/text_data/json_data/addons.json`이 애드온 ID, 표시 이름, 호환 프로젝트 타입,
스캐폴드 원본과 문서 복사 규칙의 단일 설정 지점이다. 키가 애드온 ID다. `AddonDataManager`가 읽는다
(2026-10-09까지는 `config/bootstrap_config.json`의 `addons`였다).

```json
{
  "supabase": {
    "profiles": {
      "nodejs-front": {
        "display_name": "Supabase (Node.js)",
        "template_path": "templates/addons/supabase/profiles/nodejs-front/scaffold",
        "output_path": "src/core/addons/supabase",
        "package_dependencies": [
          "@supabase/supabase-js",
          "@supabase/ssr"
        ],
        "docs_copy": [
          {
            "path": "templates/addons/supabase/docs/SUPABASE_INTEGRATION_WORKFLOW.md",
            "destination": "addons/supabase",
            "mode": "file"
          }
        ]
      }
    }
  }
}
```

프로필이 없는 프로젝트 타입에는 해당 애드온을 설치할 수 없다.

## 4) 실행 책임

- GUI는 선택한 프로젝트 타입에 호환되는 애드온만 체크박스로 표시한다.
- GUI는 선택 결과를 반복 가능한 `--addon <id>` 인자로 전달한다.
- CLI는 애드온 존재 여부와 프로젝트 타입 호환성을 최종 검증한다.
- CLI는 기본 타입 스캐폴드 이후 애드온 `scaffold/`를 프로젝트 루트에 합성한다.
- 프레임워크 초기화와 함께 실행하면 프로필의 `package_dependencies`를 중복 제거해 설치한다.
- 프레임워크 초기화와 함께 실행하면 프로필의 `setup_commands`를 실행하고 `package_scripts`를 `package.json`에 넣는다.
- 프레임워크 초기화와 함께 실행하면, 프로젝트를 다 만든 뒤 프로필의 `verify_commands`를 실행한다 (아래 4-1).
- 프레임워크 초기화와 함께 실행하면 프로필의 `manifest_permissions`를 브라우저 확장의 `wxt.config.ts`에 넣는다.
  애드온의 코드가 쓰는 브라우저 API에 필요한 권한만 적는다. 예: Supabase의 WXT 프로필은 `["storage"]`.
  권한이 없으면 그 API가 아예 없는 것으로 나와, 타입 검사와 빌드는 통과하고 실행 중에야 오류가 난다 (2026-10-04에 실제로 확인).
- 애드온이 프레임워크가 만든 파일을 고치는 일(`package_scripts`, `manifest_permissions`, 아래 4-1의 ESLint 제외 경로, `disable_config_options`, `vite_plugins`, `tsconfig_include`)은
  하나씩 따로 한다. 파일이 없거나 모양이 달라 하나를 하지 못하면 그 일만 건너뛰고 경고로 남긴다 (`ENGINE_BRIDGE_V1.md`의 바깥 도구 항목).
- 기본 AgentWorks 문서 복사 이후 애드온 매뉴얼을 지정된 docs 경로에 합성한다.
- 애드온 매뉴얼은 기본 `project-rules/`와 분리해 `AgentWorks/docs/addons/<addon_id>/`에 둔다.
- 플랫폼 규칙 문서(`*_PLATFORM_PROFILE_*`)는 타입 템플릿의 `project-rules/` 안에 있다. 애드온 경로로 쓰지 않는다.
- 선택된 모든 애드온을 순회해 `AgentWorks/docs/addons/ADDON_INDEX.md`를 동적으로 생성한다.
- 생성되는 `ADDON_INDEX.md`에는 외부 애드온의 공통 Manager·Repository 경계를 짧게 안내한다.
- 애드온이 하나 이상이면 생성 프로젝트의 `AgentWorks/docs/INDEX.md`에 `ADDON_INDEX.md` 탐색 링크를 추가하고,
  구조도에 `addons/`를 더한다. 타입 템플릿의 색인에는 애드온 이야기가 없다.
- 선택하지 않은 애드온은 폴더와 문서를 남기지 않는다.
- 애드온의 공용 매뉴얼(`templates/addons/<addon>/docs/`)에는 특정 타입의 이야기를 쓰지 않는다. 타입마다 다른 내용은 프로필 안내서
  (`templates/addons/<addon>/profiles/<타입>/docs/`)에 쓴다.
- 애드온이 하나 이상이면 생성 프로젝트의 루트 `AGENTS.md` 끝에 `## Add-ons` 항목을 덧붙인다 (아래 4-2).

생성 프로젝트의 문서 탐색 흐름은 다음과 같다.

```text
AGENTS.md  (## Add-ons: 애드온별 문서 경로와 규칙 전문)
AgentWorks/docs/INDEX.md
└─ addons/ADDON_INDEX.md
   ├─ <addon-a>/<manual>.md
   └─ <addon-b>/<manual>.md
```

애드온 추가는 기존 `project-rules/` 문서 원본을 수정하지 않는다. 최상위 docs index에는
설치된 애드온의 별도 색인으로 이동하는 탐색 링크만 동적으로 추가한다.

## 4-1) 외부 도구에 기대는 애드온

애드온이 `npx <도구>@latest`처럼 외부 도구의 최신 버전에 기대면, 그 도구가 바뀔 때 애드온이 깨질 수 있다.
2026-10-04에 Cloudflare Workers 애드온이 그랬다. vinext가 `wrangler` 대신 `cf`를, `wrangler.jsonc` 대신
`cloudflare.config.ts`를 쓰도록 바뀌었는데, 우리 스크립트와 문서는 `wrangler`를 직접 부르고 있었다.

- 외부 도구가 내부에서 쓰는 도구나 파일 이름을 `package_scripts`와 문서에 직접 적지 않는다.
  외부 도구가 `package.json`에 넣어 주는 스크립트에 맡긴다. 예: `cloudflare:deploy`는 `npm run deploy:vinext`.
- 프로필에 `verify_commands`를 둔다. 프로젝트를 다 만든 뒤(문서 복사와 Git 커밋 뒤) 맨 마지막 단계로 실행한다.
  통과하지 않은 명령이 있어도 나머지를 끝까지 돌리고, 통과하지 않은 명령마다 경고("프로젝트는 만들었지만 만든 뒤 검증이 통과하지 않았습니다")로 남긴다.
  생성은 성공으로 끝내고, 어느 애드온의 어떤 명령인지 알린다.
  외부 도구가 다시 바뀌어 맞지 않게 되면 만든 직후에 바로 드러난다.
  같은 단계에서 타입 자체의 검증(그 타입을 만드는 클래스의 `VerifyCommands`, `managers/project_builder_manager/builders/`)도 실행한다. 타입의 것이 먼저다.
- 검증 명령은 빌드를 하지 않고 파일을 남기지 않는 점검이어야 한다. Cloudflare는 `cloudflare:check`
  (`vinext check`와 배포 dry-run)를 쓴다. 빌드까지 돌리면 결과물 폴더가 생기고, vinext가 `.next/types/routes.d.ts`를
  덮어써서 방금 만든 프로젝트의 타입 검사가 실패한다. 빌드를 포함한 확인은 사용자가 돌리는 `cloudflare:verify`에 둔다.
- 외부 도구의 빌드가 프레임워크의 파일을 덮어쓰면, 그 빌드를 돌리는 스크립트 끝에서 되돌린다.
  `cloudflare:verify`와 `cloudflare:deploy`는 `next typegen`으로 끝난다. 앞 단계가 실패하면 되돌리지 못하므로,
  타입 검사 자체도 `npm run typecheck`(낡은 타입을 지우고 `next typegen`으로 다시 만든 뒤 `tsc --noEmit`)로 하게 해서 어느 경우에도 통과하게 둔다.
- 초기화 도구(`setup_commands`)가 `.gitignore`에 새로 넣은 최상위 폴더는 그 도구의 빌드 결과물로 보고,
  ESLint 제외 경로에도 자동으로 넣는다. 결과물 폴더 이름을 애드온 데이터에 적어 두지 않아도 도구가 폴더를 바꾸면 따라간다.
  `eslint_ignore_paths`는 도구가 `.gitignore`에 넣지 않는 경로가 있을 때만 쓴다.
- 외부 도구가 스크립트 이름 자체를 바꾸면 이 방식도 깨진다. 그 경우는 검증 단계가 경고로 알려 준다. 생성기가 고치지는 않고, 만든 프로젝트의 에이전트가 경고 문서를 보고 고친다.
- 프레임워크가 기본으로 켜 두는 옵션 가운데 애드온의 구성과 함께 쓸 수 없는 것은 프로필의 `disable_config_options`에 적는다
  (설정 파일의 경로와 옵션 이름). 초기화 명령을 실행한 뒤, 설정 파일에서 켜져 있는 그 옵션(`이름: true,`)을 줄째로 뺀다.
  원래 없으면 아무것도 하지 않는다. 옵션이 다른 모양으로 남아 있어서 빼지 못하면 그 파일은 바꾸지 않고 경고로 남긴다.
  - 지금은 Cloudflare 애드온이 `next.config.ts`의 `cacheComponents`와 `partialPrefetching`을 끈다. Next.js의 생성 도구가 이 둘을 기본으로 켜기 시작했는데,
    캐시 저장소 없이 올리는 이 구성에서는 배포 도구가 캐시 저장소 설정을 요구하며 사전 점검을 거절한다. 생성 도구에는 끄는 옵션이 없다.
  - 끈 이유와 다시 켜는 방법은 애드온의 문서와 `agent_rules`에 적는다. 테스트가 끈 옵션마다 두 문서에 이름이 있는지 본다.
  - 배포 도구가 그 옵션을 받아들이게 바뀌면 이 목록에서 지운다.
- 프레임워크가 자기 빌드에만 연결해 둔 것을 초기화 도구의 Vite 빌드에도 연결해야 하면 프로필의 `vite_plugins`에 적는다
  (Vite 설정 파일의 경로, 플러그인 패키지, 가져올 이름, 범위를 따올 패키지, 넣는 조건). 초기화 명령을 실행한 뒤, 조건이 맞으면
  플러그인을 개발 의존성으로 깔고 설정 파일의 맨 앞 import 앞과 `plugins` 목록의 맨 앞에 넣는다.
  조건이 맞지 않거나 플러그인이 `package.json`에 이미 있으면 아무것도 하지 않는다. 넣을 자리를 찾지 못하면 플러그인을 깔지 않고 경고로 남긴다.
  - 지금은 Cloudflare 애드온이 `vite.config.ts`에 `@tailwindcss/vite`를 넣는다. Next.js의 생성 도구는 Tailwind를 `next.config.ts`의 Turbopack 로더로만 연결하는데,
    vinext는 그 로더를 쓰지 않는다. 연결하지 않아도 빌드와 사전 점검은 성공으로 끝나고, vinext 쪽 화면에서만 Tailwind 클래스의 스타일이 빠진다.
  - 플러그인의 버전은 적어 두지 않는다. 프로젝트의 `package.json`에 `tailwindcss`가 적힌 범위 그대로 깐다.
  - 넣는 조건: 프로젝트에 `@tailwindcss/turbopack`이 있고 `@tailwindcss/postcss`는 없을 때. PostCSS 설정은 Vite도 읽으므로 그때는 넣지 않는다.
  - 넣은 이유는 애드온의 문서에 적는다. 테스트가 넣은 플러그인마다 문서에 설정 파일과 패키지의 이름이 있는지 본다.
  - vinext가 스스로 연결하게 되거나 Next.js의 생성 도구가 Vite도 읽는 방식으로 바꾸면 이 목록에서 지운다.
- 초기화 도구가 만들어 두는 타입 파일을 타입 검사가 읽어야 하면 프로필의 `tsconfig_include`에 그 경로를 적는다. 초기화 명령을 실행한 뒤,
  `tsconfig.json`의 `include`에 없는 경로만 마지막 항목 뒤에 더한다. 다른 줄은 그대로 둔다. `include` 목록을 찾지 못하면 그 파일은 바꾸지 않고 경고로 남긴다.
  - 지금은 Cloudflare 애드온이 `.cloudflare/types/**/*.ts`를 넣는다. vinext의 초기화가 그렇게 하라고 안내하지만 스스로 넣지는 않는다.
    넣지 않으면 binding을 쓰는 코드(`cloudflare:workers`)에서 타입 검사가 실패한다.
  - 그 폴더는 Vite가 돌 때 생기고 Git에 올라가지 않는다. 넣은 이유와 언제 돌려야 하는지는 애드온의 문서에 적는다. 테스트가 넣는 경로마다 문서에 있는지 본다.
  - vinext가 스스로 넣게 되면 이 목록에서 지운다.

## 4-2) 에이전트가 반드시 읽어야 하는 규칙

애드온 매뉴얼은 `AgentWorks/docs/addons/` 아래에 있어서, 에이전트가 색인을 따라가야 읽힌다. 따라가지 않으면
모르고 지나가는 규칙이 생긴다. 지키지 않으면 헛도는 규칙은 에이전트가 항상 읽는 루트 `AGENTS.md`에 직접 넣는다.

- 프로필에 `agent_rules`(규칙 파일 경로)를 둔다. 예: `templates/addons/cloudflare-workers/profiles/nodejs-front/AGENT_RULES.md`.
- 규칙 파일은 제목 없이 `- ` 목록만 쓴다. 생성 프로젝트의 `AGENTS.md` → `## Add-ons` → `### <표시 이름>` 아래에 그대로 들어간다.
- `## Add-ons`에는 고른 애드온마다 매뉴얼 경로(`- 문서: ...`)가 들어간다. `agent_rules`가 없는 애드온은 경로만 들어간다.
- 규칙 파일에는 매뉴얼을 읽지 않아도 지켜야 하는 것만 짧게 쓴다. 절차와 배경은 매뉴얼에 둔다.
- 규칙 파일은 `scaffold/`와 `docs/` 밖에 두어, 생성 프로젝트로 파일째 복사되지 않게 한다.
- 구현: `AddonManager.WriteAgentRules` (문서 복사 단계, 기본 문서와 애드온 매뉴얼을 복사한 뒤).

## 5) 생성 코드 경계

외부 서비스 기반은 플랫폼 아키텍처가 지정한 `core` 아래에 둔다. TypeScript 계열 Supabase의
현재 기준 위치는 다음과 같다.

```text
src/core/addons/supabase/
```

- 애드온 기반은 Panel이나 특정 도메인 Manager를 역참조하지 않는다.
- 실제 도메인 Repository와 Manager 연결은 생성 프로젝트에서 설계한다.
- 외부 애드온은 단일 Panel에서만 사용하더라도 도메인 Manager 경계를 두는 예외로 취급한다.
- 실제 공급자 호출은 Repository adapter에 두고, 공급자 이름의 거대 Manager를 만들지 않는다.
- 환경변수, 비밀값, 원격 프로젝트 ID를 템플릿에 고정하지 않는다.
- DB schema, migration, 인증 UI는 사용자와 요구사항을 협의한 뒤 추가한다.
- 초기 코드는 환경 검증, provider Client, 오류 변환, 최소 Auth Gateway와 생성 타입 자리까지만 제공한다.

## 6) 확장 원칙

새 애드온 또는 새 플랫폼을 추가할 때는 프로필 디렉터리와 설정 항목을 추가한다. GUI에 애드온별
조건문을 추가하지 않는다. 기능 하위 선택, 의존성, 충돌 규칙은 실제 필요가 확인된 뒤 설정 계약을
확장한다.

## 7) 새 외부 서비스 애드온 정제 절차

Supabase는 첫 구현 사례이며, 이후 API·인증·저장소 공급자도 같은 순서로 범위를 정제한다.

1. 먼저 지원할 프로젝트 타입과 지원하지 않을 타입을 명시한다.
2. 공식 SDK의 환경값, 실행 위치, 인증 상태 저장 방식과 비밀값 경계를 확인한다.
3. 모든 프로젝트에서 재사용할 수 있는 provider 기반과 프로젝트별 도메인 코드를 구분한다.
4. 프로젝트 타입별 독립 프로필에 환경 검증, Client 생성, 공통 오류와 최소 Gateway만 둔다.
5. 실제 리소스 이름, schema, callback, UI와 도메인 Repository는 자동 생성하지 않는다.
6. 공통 협업 절차 매뉴얼 하나와 플랫폼별 연결 매뉴얼을 함께 제공한다.
7. 의존성 설치, 생성 파일, 문서 색인과 비호환 타입 거부를 자동 검증한다.
8. 실제 프로젝트에서는 로컬 MVP 후 사용자와 원격 데이터·권한 계약을 합의하고 연결한다.
9. CLI/코드 검사, 공급자 대시보드, 사용자 직접 확인의 세 층으로 완료를 검증한다.

새 애드온의 성공 기준은 SDK 호출 예시를 많이 생성하는 것이 아니다. 생성 직후에는 안전한 공통 진입점이
있고, 후속 작업에서는 사용자와 합의한 도메인 경계를 훼손하지 않은 채 원격 API를 연결할 수 있어야 한다.
