# Supabase Electron Guide

## 생성되는 기반

```text
src/core/addons/supabase/
├─ index.ts
├─ SupabaseEnvironment.ts
├─ SupabaseRendererClient.ts
├─ SupabaseError.ts
├─ auth/
│  └─ SupabaseAuthGateway.ts
└─ generated/
   └─ Database.types.ts
```

아래 패키지가 필요하다. `package.json`에 없으면 설치한다.

```bash
npm install @supabase/supabase-js
```

## 환경값 주입

Electron webpack/renderer의 환경변수 노출 방식은 프로젝트 설정마다 다르므로 기본 코드는 특정 dotenv loader를
가정하지 않는다. 설정 Manager가 공개 환경값을 명시적으로 등록한다.

```ts
import
{
    ConfigureSupabaseEnvironment,
    GetSupabaseRendererClient,
} from "@/core/addons/supabase";

ConfigureSupabaseEnvironment(SupabaseUrl, SupabasePublishableKey);
const Supabase = GetSupabaseRendererClient();
```

- publishable URL/key를 어디서 읽을지는 webpack define과 설정 파일 가운데 하나로 결정한다. `preload.ts`는 고치지 않는다.
- service role key는 renderer와 preload bridge에 넣지 않는다.
- main process에 관리자 Client를 자동 생성하지 않는다.

## Renderer session storage

기본 Client는 renderer의 `localStorage`가 있으면 사용한다. 더 강한 보호가 필요한 앱은
`SupabaseAuthStorage` 계약을 구현해 `GetSupabaseRendererClient(CustomStorage)`에 주입한다.
Client는 처음 부를 때 한 번 만들어진다. storage를 쓰려면 첫 호출에서 넘긴다. 인자 없이 먼저 부르면 기본 storage로 만들어지고, 그 뒤에 다른 storage를 넘기면 멈춘다.

```ts
const Supabase = GetSupabaseRendererClient(CustomStorage);
```

CustomStorage가 main process나 OS credential store를 사용한다면 그 일은 `src/managers/process_bridge/`의 Manager가 맡는다. `preload.ts`는 고치지 않는다. storage 구현을 어디에 두고 누가 그 Manager를 부르는지는 규칙 문서가 아직 정하지 않았다. 필요해지면 사용자와 먼저 정한다.
renderer에서 Node API를 직접 import하지 않는다.

## Auth를 붙일 때

기본 코드는 URL 자동 감지를 끈다. OAuth, Magic Link와 password recovery는 Electron custom protocol 또는
별도 web callback 설계가 먼저 필요하기 때문이다.

사용자와 다음 항목을 결정한다.

- 브라우저를 열어 인증할지, 앱 내부 창을 사용할지?
- custom protocol/deep link를 installer와 OS에 어떻게 등록할지?
- callback URL을 Supabase allow list에 어떻게 등록할지?
- single-instance 앱에서 두 번째 실행의 callback을 기존 창으로 어떻게 전달할지?
- 패키징된 앱과 개발 실행의 callback이 어떻게 다른지?

callback은 메인 프로세스가 받는다. 받은 값은 `src/managers/process_bridge/`의 Manager에 넘기고, Manager가 이벤트로 화면에 알린다.
받는 연결 때문에 `src/main.ts`나 `src/app/desktop/`의 시작 코드를 고쳐야 하면, 고치기 전에 사용자와 먼저 정한다 (이 파일들은 기능을 더하려고 고치지 않는다: `ARCHITECTURE_RULES_PANEL_SECTION_ELECTRON_V1.md` 7-1). Section에서 protocol이나 IPC를 직접 처리하지 않는다.

## 도메인 API 연결

1. migration/RLS와 생성 DB 타입을 확정한다.
2. renderer에서 수행할 사용자 권한 쿼리인지 main process 작업인지 결정한다.
3. 일반 사용자 CRUD는 `src/core/infra/<domain>/Supabase<Domain>Repository.ts`에서 Renderer Client로 처리한다.
4. native 권한이 필요한 작업은 `src/managers/process_bridge/`에 Manager를 더해 처리한다. `preload.ts`는 고치지 않는다.
5. 개발 실행과 패키징 빌드에서 session 저장·복구·로그아웃을 각각 확인한다.

## 보안 기준

- `contextIsolation`을 유지한다.
- renderer `nodeIntegration`을 활성화하지 않는다.
- service role key를 배포 앱에 포함하지 않는다.
- 관리자 권한은 신뢰 가능한 별도 서버/Edge Function/RLS 정책으로 제한한다.
- localStorage 사용이 제품 보안 요구사항에 맞지 않으면 출시 전에 storage adapter를 교체한다.

