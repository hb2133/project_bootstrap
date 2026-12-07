# Supabase WXT Guide

## 생성되는 기반

```text
src/core/addons/supabase/
├─ index.ts
├─ SupabaseEnvironment.ts
├─ SupabaseExtensionClient.ts
├─ SupabaseError.ts
├─ auth/
│  ├─ SupabaseAuthGateway.ts
│  └─ WxtSupabaseAuthStorage.ts
└─ generated/
   └─ Database.types.ts
```

아래 패키지가 필요하다. `package.json`에 없으면 설치한다.

```bash
npm install @supabase/supabase-js
```

## 환경변수

WXT는 runtime에 노출할 환경변수에 `WXT_` 또는 `VITE_` 접두사를 요구한다.

```dotenv
WXT_SUPABASE_URL=https://<project-ref>.supabase.co
WXT_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

- `.env`로 시작하는 파일은 Git에 들어가지 않는다 (`.gitignore`의 `.env*`).
  저장소를 새로 받은 사람은 위의 두 값을 `.env`에 직접 넣는다.
- `.env.local`, mode/browser별 dotenv 파일은 실제 배포 전략에 맞춰 선택한다.
- extension bundle에는 service role key를 넣지 않는다.
- `app.config.ts`에 비밀값을 하드코딩하지 않는다.

## extension storage

기본 Client는 host page `localStorage`를 사용하지 않고 `browser.storage.local` adapter를 사용한다.
content script에서 host origin의 localStorage에 Auth token을 저장하는 일을 피하기 위한 경계다.

이 저장소는 manifest에 `storage` 권한이 있어야 동작한다. 권한이 없으면 `browser.storage`가 아예 없는 것으로 나와서,
타입 검사와 빌드는 통과하고 실행 중에 `Cannot read properties of undefined (reading 'local')` 오류가 난다.

`wxt.config.ts`의 `manifest.permissions`에 `storage`가 없으면 아래처럼 추가한다.

```ts
export default defineConfig({
    manifest: {
        permissions: ["storage"],
    },
});
```

## Client 사용

```ts
import { GetSupabaseExtensionClient } from "@/core/addons/supabase";
```

- popup/options/sidepanel/background/content가 같은 Client 인스턴스를 공유한다고 가정하지 않는다.
- 각 JavaScript realm은 자기 singleton을 만들고 extension storage를 통해 session 값을 공유한다.
- background service worker의 중단과 재시작을 고려해 메모리 상태를 진실의 원천으로 두지 않는다.
- Section이나 entrypoint에 쿼리를 직접 넣지 않고 Repository adapter를 통한다.

## Auth를 붙일 때

기본 코드는 URL 자동 감지를 끈다. 확장 프로그램의 callback과 OAuth/Magic Link 흐름은 프로젝트별로 다르기 때문이다.

사용자와 다음 항목을 먼저 결정한다.

- popup이 닫혀도 이어져야 하는 인증 흐름인가?
- options page 또는 별도 web callback을 사용할 것인가?
- 브라우저별 extension ID와 redirect URL을 어떻게 관리할 것인가?
- Chrome/Firefox 양쪽을 지원하는가?

callback이 확정되기 전에는 웹 프로젝트의 Magic Link 코드를 그대로 복사하지 않는다.

## 도메인 API 연결

1. migration/RLS와 생성 DB 타입을 먼저 확정한다.
2. `src/core/infra/<domain>/Supabase<Domain>Repository.ts`를 만든다.
3. Repository가 `GetSupabaseExtensionClient()`를 사용하게 한다.
4. background 전용 작업인지 UI surface 작업인지 실행 위치를 정한다.
5. background에서 해야 하는 일이면 `src/managers/process_bridge/`에 Manager를 만들고, 화면은 process bridge로 그 Manager를 부른다 (규칙 문서 `ARCHITECTURE_RULES_PANEL_SECTION_WXT_V1.md` 8-8). 메시지를 직접 주고받는 길을 따로 만들지 않는다.
6. Chrome/Firefox 개발 빌드에서 session 복구와 CRUD를 각각 확인한다.

## 공식 WXT 참고

- 환경변수: https://wxt.dev/guide/essentials/config/environment-variables.html
- 프로젝트 구조: https://wxt.dev/guide/essentials/project-structure
