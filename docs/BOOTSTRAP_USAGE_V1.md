# BOOTSTRAP USAGE V1

## 1) 문서 역할
- 이 문서는 `project_bootstrap` 세트의 사용법을 설명한다.
- 목적은 새 프로젝트를 시작할 때 panel-section 기준 기본 폴더와 문서를 빠르게 세팅하는 것이다.

## 2) 현재 전제
- 현재 `project_bootstrap`는 `0.GlobalDocs` 안에 있다.
- 현재 버전은 `project_bootstrap` 내부 템플릿 폴더를 직접 복사한다.

```text
project_bootstrap/
├─ AGENTS.md
├─ AgentWorks/
│  ├─ INDEX.md
│  ├─ docs/
│  │  ├─ INDEX.md
│  │  └─ project-rules/
│  ├─ WorkDocs/
│  └─ planning/
├─ docs/
│  ├─ BOOTSTRAP_USAGE_V1.md
│  └─ PREREQUISITES_USAGE_V1.md
├─ addons/
│  └─ <addon>/profiles/<project_type>/
└─ scripts/
```

## 3) 지원 타입
- `nodejs-front`
- `wxt-browser-extension`
- `electron-desktop`
- `flutter-desktop`
- `flutter-mobile`

## 4) 기본 명령
```bash
python3 scripts/bootstrap.py <project_type> <project_name> <target_path>
```

## 5) 주요 옵션
- `--use-existing-root`
  - `<target_path>/<project_name>`이 이미 있을 때 그 폴더를 그대로 사용한다.
- `--init-framework`
  - 타입에 맞는 프레임워크 초기화 명령을 실행한다.
- `--git`
  - 로컬 git 저장소를 초기화하고 첫 커밋을 만든다.
- `--dry-run`
  - 실제로 만들지 않고 어떤 작업을 할지 출력만 한다.
- `--wxt-ui-entry <popup|sidepanel|options|newtab>`
  - `wxt-browser-extension` 타입에서 기본 UI 엔트리포인트를 선택한다.
  - 지정하지 않으면 `popup`이 기본값이다.
- `--addon <addon_id>`
  - 현재 프로젝트 타입과 호환되는 선택형 애드온의 폴더와 매뉴얼을 합성한다.
  - 여러 애드온을 고를 때는 `--addon`을 반복한다.

예시:

```bash
python3 scripts/bootstrap.py nodejs-front sample-app /projects --addon supabase
```

## 6) 생성 결과

```text
<project_root>/
├─ AGENTS.md
├─ log/
│  └─ bootstrap.log
└─ AgentWorks/
   ├─ INDEX.md
   ├─ docs/
   │  ├─ INDEX.md
   │  ├─ project-rules/
   │  │  ├─ architecture/
   │  │  ├─ review/
   │  │  └─ platform/
   │  ├─ reports/
   │  └─ architecture/
   ├─ WorkDocs/
   │  ├─ README.md
   │  ├─ WORKDOCS_GUIDELINES.md
   │  ├─ create_workdoc.py
   │  ├─ query_workdocs.py
   │  ├─ tags/
   │  ├─ cooperation/
   │  ├─ bugfix/
   │  └─ templates/
   └─ planning/
```

- `AgentWorks/docs/project-rules/architecture/`
  - 공용 `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
  - 플랫폼별 `PANEL_SECTION`, `PANEL_LAYER` 문서
- `AgentWorks/docs/project-rules/review/`
  - 플랫폼별 review scoring guide
- `AgentWorks/docs/project-rules/platform/`
  - Flutter / Electron처럼 플랫폼 profile이 필요한 타입만 생성하고 문서를 복사
  - 애드온 폴더가 아니며 Node.js/WXT처럼 별도 플랫폼 문서가 없으면 빈 폴더도 만들지 않음
- `AgentWorks/WorkDocs/`
  - 작업 단위 문서, TODO, 체크리스트, 리뷰 상태, 커밋 가능 여부를 관리하는 운영 공간
  - 새 작업 루트는 `AgentWorks/WorkDocs/create_workdoc.py`로 생성
  - 기존 작업 조회는 `AgentWorks/WorkDocs/query_workdocs.py`로 수행
- `AgentWorks/planning/`
  - panel / section 기준 planning 시작 세트를 복사
  - 디자인 모델용 persona와 panel 생산라인 reference도 함께 포함한다.
  - panel별 html 프롬프트와 html 시안도 `AgentWorks/planning/` 안에서 관리한다.

선택한 애드온이 있으면 애드온 프로필의 `scaffold/`는 프로젝트 루트에 합쳐지고,
프로필의 연동 매뉴얼은 `AgentWorks/docs/addons/<addon_id>/`에 추가된다.
선택된 모든 애드온은 동적으로 생성되는 `AgentWorks/docs/addons/ADDON_INDEX.md`에 등록된다.
`project-rules/platform/`과 `addons/`는 이름만 다른 같은 폴더가 아니라 역할과 위치가 다른 형제 계층이다.
생성된 `AgentWorks/docs/INDEX.md`의 구조도도 실제 존재하는 `addons/`와 플랫폼 규칙 문서 여부에 맞춰 갱신된다.
`ADDON_INDEX.md`에는 별도 아키텍처 문서를 추가하지 않고, 외부 애드온의 공통 Manager·Repository 경계만 짧게 안내한다.

## 7) 선택형 애드온

현재 시험 지원 범위:

- `nodejs-front` → `Supabase (Node.js)`
- `wxt-browser-extension` → `Supabase (WXT)`
- `electron-desktop` → `Supabase (Electron)`

Supabase 애드온은 플랫폼별 환경·Client·오류·최소 Auth Gateway·DB 타입 자리를 생성한다. 실제 테이블,
migration, 로그인 방식/UI와 도메인 Repository는 만들지 않는다.

```text
src/core/addons/supabase/
├─ index.ts
├─ SupabaseEnvironment.ts
├─ <Platform>Client.ts
├─ SupabaseError.ts
├─ auth/
│  └─ SupabaseAuthGateway.ts
└─ generated/
   └─ Database.types.ts

AgentWorks/docs/
├─ INDEX.md                         # ADDON_INDEX 탐색 링크가 동적으로 추가됨
└─ addons/
   ├─ ADDON_INDEX.md                # 선택된 모든 애드온 목록과 개요
   └─ supabase/
      ├─ SUPABASE_INTEGRATION_WORKFLOW.md
      └─ SUPABASE_<PLATFORM>_GUIDE.md
```

`--init-framework`와 함께 선택하면 Node.js는 `@supabase/supabase-js`, `@supabase/ssr`를 설치하고,
WXT/Electron은 `@supabase/supabase-js`를 설치한다. 기존 프로젝트에 골격만 합성하면 매뉴얼의 설치 명령을
직접 실행한다.

Flutter 타입에서 `--addon supabase`를 지정하면 호환성 오류로 중단한다. 실제 DB 구조,
migration, 인증과 도메인 Repository는 생성된 프로젝트에서 사용자와 협의한 뒤 구현한다.

## 8) 타입별 복사 / 스캐폴드 규칙
### 8-1) nodejs-front
- 프레임워크 초기화:
  - `npx --yes create-next-app@latest <ProjectName> --ts --app --src-dir --eslint --use-npm --yes --disable-git`
- 문서:
  - `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
  - `ARCHITECTURE_RULES_PANEL_SECTION_NODEJS_NEXTJS_V1.md`
  - `ARCHITECTURE_RULES_PANEL_LAYER_NODEJS_NEXTJS_V1.md`
  - `REVIEW_SCORING_GUIDE_PANEL_SECTION_NODEJS_NEXTJS_V1.md`
- 기본 스캐폴드:
  - `src/app/navigation/AppNavigator.ts`
  - `src/app/panel_layer/PanelLayerHost.tsx`
  - `src/app/shell/AppShell.tsx`
  - `src/core/{config,infra,localization,services}/`
  - `src/design/GlobalDesign.global.tsx`
  - `src/design/tailwind.config.ts`
  - `src/managers/`
  - `src/panels/base/`
  - `src/panels/layered/`

### 8-2) flutter-desktop
- 프레임워크 초기화:
  - `flutter create <ProjectName> --platforms=linux,windows`
- 문서:
  - `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
  - `ARCHITECTURE_RULES_PANEL_SECTION_FLUTTER_V1.md`
  - `ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md`
  - `REVIEW_SCORING_GUIDE_PANEL_SECTION_FLUTTER_V1.md`
  - `FLUTTER_PLATFORM_PROFILE_DESKTOP_V2.md`
- 기본 스캐폴드:
  - `lib/app/router/app_router.dart`
  - `lib/app/navigation/app_navigator.dart`
  - `lib/app/panel_layer/panel_layer_host.dart`
  - `lib/app/shell/app_shell.dart`
  - `lib/core/{config,infra,localization,services}/`
  - `lib/design/global_design.dart`
  - `lib/managers/`
  - `lib/panels/base/`
  - `lib/panels/layered/`

### 8-3) flutter-mobile
- 프레임워크 초기화:
  - `flutter create <ProjectName> --platforms=android,ios`
- 문서:
  - `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
  - `ARCHITECTURE_RULES_PANEL_SECTION_FLUTTER_V1.md`
  - `ARCHITECTURE_RULES_PANEL_LAYER_FLUTTER_V1.md`
  - `REVIEW_SCORING_GUIDE_PANEL_SECTION_FLUTTER_V1.md`
  - `FLUTTER_PLATFORM_PROFILE_MOBILE_V2.md`
- 기본 스캐폴드:
  - `lib/app/router/app_router.dart`
  - `lib/app/navigation/app_navigator.dart`
  - `lib/app/panel_layer/panel_layer_host.dart`
  - `lib/app/shell/app_shell.dart`
  - `lib/core/{config,infra,localization,services}/`
  - `lib/design/global_design.dart`
  - `lib/managers/`
  - `lib/panels/base/`
  - `lib/panels/layered/`

### 8-4) wxt-browser-extension
- 프레임워크 초기화:
  - `npx --yes wxt@latest init <ProjectName> --template react --pm npm`
- 추가 옵션:
  - `--wxt-ui-entry popup`
  - `--wxt-ui-entry sidepanel`
  - `--wxt-ui-entry options`
  - `--wxt-ui-entry newtab`
- 후처리:
  - `entrypoints/`, `assets/`를 `src/` 아래로 이동
  - `wxt.config.ts`에 `srcDir: 'src'` 추가
  - 기본 React UI 엔트리를 선택한 이름의 엔트리포인트로 정리
  - `npm install` 실행
- 문서:
  - `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
  - `ARCHITECTURE_RULES_PANEL_SECTION_WXT_V1.md`
  - `ARCHITECTURE_RULES_PANEL_LAYER_WXT_V1.md`
  - `REVIEW_SCORING_GUIDE_PANEL_SECTION_WXT_V1.md`
- 기본 스캐폴드:
  - `.env`
  - `.env.publish`
  - `web-ext.config.ts`
  - `src/app.config.ts`
  - `src/entrypoints/`
  - `src/app/navigation/AppNavigator.ts`
  - `src/app/panel_layer/PanelLayerHost.tsx`
  - `src/app/shell/AppShell.tsx`
  - `src/core/{config,infra,localization,services}/`
  - `src/design/GlobalDesign.global.tsx`
  - `src/managers/`
  - `src/panels/base/`
  - `src/panels/layered/`

### 8-5) electron-desktop
- 프레임워크 초기화:
  - `npx --yes create-electron-app@latest <ProjectName> --template=webpack-typescript`
- 후처리:
  - Forge 기본 starter를 `src/main.ts`, `src/preload.ts`, `src/app/desktop/`, `src/app/frontend/` 구조로 교체
- 문서:
  - `ARCHITECTURE_RULES_PANEL_SECTION_CORE_V1.md`
  - `ARCHITECTURE_RULES_PANEL_SECTION_ELECTRON_V1.md`
  - `ARCHITECTURE_RULES_PANEL_LAYER_ELECTRON_V1.md`
  - `REVIEW_SCORING_GUIDE_PANEL_SECTION_ELECTRON_V1.md`
  - `ELECTRON_PLATFORM_PROFILE_DESKTOP_V1.md`
- 기본 스캐폴드:
  - `src/main.ts`
  - `src/preload.ts`
  - `src/index.html`
  - `src/app/desktop/`
  - `src/app/frontend/main.tsx`
  - `src/app/frontend/App.tsx`
  - `src/app/frontend/navigation/AppNavigator.ts`
  - `src/app/frontend/panel_layer/PanelLayerHost.tsx`
  - `src/app/frontend/shell/AppShell.tsx`
  - `src/core/{config,infra,localization,services}/`
  - `src/design/GlobalDesign.global.tsx`
  - `src/managers/`
  - `src/panels/base/`
  - `src/panels/layered/`

## 9) 권장 작업 순서
1. bootstrap으로 프로젝트 루트와 문서 폴더를 만든다.
2. `AgentWorks/INDEX.md`를 읽는다.
3. `AgentWorks/docs/project-rules/architecture/`를 먼저 읽는다.
4. 플랫폼 타입이면 `AgentWorks/docs/project-rules/platform/`을 읽는다.
5. 실제 작업 진행은 `AgentWorks/WorkDocs/README.md`를 기준으로 시작한다.
6. 새 작업 루트는 `AgentWorks/WorkDocs/create_workdoc.py`로 만든다.
7. planning 결과를 `AgentWorks/planning/`에 넣는다.
8. html 프롬프트와 html 초안은 `AgentWorks/planning/` 안에서 panel 폴더 기준으로 관리한다.
9. Codex 또는 디자인 모델은 `AgentWorks/docs -> AgentWorks/WorkDocs -> AgentWorks/planning` 순서로 읽는다.

## 10) 주의사항
- 현재 버전은 `project_bootstrap` 내부 템플릿을 복사한다.
- 기존 프로젝트에 적용할 때는 `--use-existing-root`를 사용하는 편이 좋다.
- `--git`은 로컬 저장소 초기화까지만 한다.
- `CLAUDE.md`와 `log/`는 bootstrap이 Git 제외 항목에 추가한다.
