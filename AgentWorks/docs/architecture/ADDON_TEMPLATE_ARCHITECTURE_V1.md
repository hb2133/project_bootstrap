# Add-on Template Architecture V1

## 1) 목적

프로젝트 타입별 기본 스캐폴드 위에 외부 서비스 연동 준비물을 선택적으로 합성한다.
애드온은 복수 선택할 수 있으며, 실제 원격 서비스 구성이나 프로젝트별 도메인 설계를 대신하지 않는다.

## 2) 저장 구조

```text
addons/
└─ <addon_id>/
   ├─ README.md
   └─ profiles/
      └─ <project_type>/
         ├─ scaffold/              # 생성 프로젝트 루트 기준 상대 경로
         └─ docs/                  # 선택 시 함께 복사할 매뉴얼 원본
```

플랫폼 초기 코드는 서로 import하는 공용 템플릿으로 묶지 않는다. Node.js, WXT, Electron처럼
개념이 유사해도 각 프로필은 독립된 복사 원본을 가진다.

## 3) 설정 계약

`config/bootstrap_config.json`의 `addons`가 애드온 ID, 표시 이름, 호환 프로젝트 타입,
스캐폴드 원본과 문서 복사 규칙의 단일 설정 지점이다.

```json
{
  "addons": {
    "supabase": {
      "profiles": {
        "nodejs-front": {
          "display_name": "Supabase (Node.js)",
          "template_path": "addons/supabase/profiles/nodejs-front/scaffold",
          "output_path": "src/core/addons/supabase",
          "package_dependencies": [
            "@supabase/supabase-js",
            "@supabase/ssr"
          ],
          "docs_copy": [
            {
              "path": "addons/supabase/docs/SUPABASE_INTEGRATION_WORKFLOW.md",
              "destination": "addons/supabase",
              "mode": "file"
            }
          ]
        }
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
- 기본 AgentWorks 문서 복사 이후 애드온 매뉴얼을 지정된 docs 경로에 합성한다.
- 애드온 매뉴얼은 기본 `project-rules/`와 분리해 `AgentWorks/docs/addons/<addon_id>/`에 둔다.
- `project-rules/platform/`은 플랫폼 고정 규칙용이며 애드온 경로로 사용하거나 `addons/`로 이름을 바꾸지 않는다.
- 내용이 없는 `project-rules/platform/`은 만들지 않고, 플랫폼 규칙 문서가 필요한 타입에서만 생성한다.
- 선택된 모든 애드온을 순회해 `AgentWorks/docs/addons/ADDON_INDEX.md`를 동적으로 생성한다.
- 생성되는 `ADDON_INDEX.md`에는 외부 애드온의 공통 Manager·Repository 경계를 짧게 안내한다.
- 애드온이 하나 이상이면 생성 프로젝트의 `AgentWorks/docs/INDEX.md`에 `ADDON_INDEX.md` 탐색 링크를 추가한다.
- 생성 프로젝트의 docs 구조도에는 실제 생성된 `addons/`와 내용이 있는 `project-rules/platform/`만 표시한다.
- 선택하지 않은 애드온은 폴더와 문서를 남기지 않는다.

생성 프로젝트의 문서 탐색 흐름은 다음과 같다.

```text
AgentWorks/docs/INDEX.md
└─ addons/ADDON_INDEX.md
   ├─ <addon-a>/<manual>.md
   └─ <addon-b>/<manual>.md
```

애드온 추가는 기존 `project-rules/architecture/` 문서 원본을 수정하지 않는다. 최상위 docs index에는
설치된 애드온의 별도 색인으로 이동하는 탐색 링크만 동적으로 추가한다.

## 5) 생성 코드 경계

외부 서비스 기반은 플랫폼 아키텍처가 지정한 `core` 아래에 둔다. TypeScript 계열 Supabase의
현재 기준 위치는 다음과 같다.

```text
src/core/addons/supabase/
```

- 애드온 기반은 Panel이나 특정 도메인 Manager를 역참조하지 않는다.
- 실제 도메인 Repository와 Manager 연결은 생성 프로젝트에서 설계한다.
- 외부 애드온은 단일 Panel에서만 사용하더라도 도메인 Manager 경계를 두는 예외로 취급한다.
- 실제 공급자 호출은 Manager가 소유한 Repository adapter에 두고, 공급자 이름의 거대 Manager를 만들지 않는다.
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
