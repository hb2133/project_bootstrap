# Supabase Node.js / Next.js Guide

## 생성되는 기반

```text
src/core/addons/supabase/
├─ index.ts
├─ SupabaseEnvironment.ts
├─ SupabaseBrowserClient.ts
├─ SupabaseServerClient.ts
├─ SupabaseError.ts
├─ auth/
│  └─ SupabaseAuthGateway.ts
└─ generated/
   └─ Database.types.ts
```

프레임워크 초기화와 함께 생성하면 다음 패키지를 설치한다.

```bash
npm install @supabase/supabase-js @supabase/ssr
```

기존 프로젝트에 골격만 복사했다면 위 명령을 직접 실행한다.

## 환경변수

`.env.local`에 다음 값을 둔다.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

- `NEXT_PUBLIC_*` 값은 브라우저에 공개된다.
- publishable key만 사용하고 service role key는 넣지 않는다.
- 환경값은 `SupabaseEnvironment.ts`를 통해서만 읽는다.

## Client 선택

Client Component, 브라우저 Action 또는 브라우저 기반 Manager adapter:

```ts
import { GetSupabaseBrowserClient } from "@/core/addons/supabase";
```

Server Component, Server Action, Route Handler:

```ts
import { CreateSupabaseServerClient } from "@/core/addons/supabase/SupabaseServerClient";
```

Server Client는 browser barrel인 `index.ts`에서 내보내지 않는다. 브라우저 bundle과 서버 전용 `cookies()`
경계가 섞이지 않도록 직접 경로로 import한다.

## Auth를 붙일 때

기본 코드에는 로그인 방식, callback route와 session proxy가 없다. 사용자와 인증 방식을 확정한 뒤 추가한다.

- 브라우저 로그인 UI는 Panel/Section과 Controller/Action 규칙을 따른다.
- 실제 Supabase Auth 호출은 Manager 또는 auth adapter에 둔다.
- callback route는 `app/auth/confirm/route.ts` 같은 얇은 진입점으로 둔다.
- Server-side Auth를 쓰면 공식 Next.js SSR 가이드에 맞춰 cookie refresh proxy를 추가한다.
- 서버에서 권한 판정 시 저장된 session 값만 신뢰하지 말고 검증된 claims/user를 사용한다.
- Magic Link/OTP/OAuth redirect URL은 로컬과 배포 환경 모두 Dashboard allow list에 등록한다.

## 도메인 API 연결

1. migration과 RLS를 먼저 적용한다.
2. `generated/Database.types.ts`를 CLI 출력으로 교체한다.
3. `src/managers/<domain>/<Domain>Repository.ts`에 도메인 인터페이스를 둔다.
4. `adapters/Supabase<Domain>Repository.ts`에서 Browser 또는 Server Client를 선택한다.
5. Supabase 오류는 `ToSupabaseError()`로 변환한다.
6. Manager/Action을 통해 Controller와 연결한다.
7. Client/Server 양쪽에서 같은 도메인 작업을 중복 구현하지 않도록 실행 위치를 먼저 정한다.

## 프로젝트별로 추가할 항목

- `proxy.ts` 또는 현재 Next.js 버전이 요구하는 session refresh 진입점
- Auth callback route
- 로그인 Panel과 Auth Manager
- 도메인 Repository adapter
- migration/RLS/RPC
- 배포 환경변수와 redirect URL

