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

아래 패키지가 필요하다. `package.json`에 없으면 설치한다.

```bash
npm install @supabase/supabase-js @supabase/ssr
```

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

브라우저에서 도는 Repository adapter (`src/core/infra/<domain>/`):

```ts
import { GetSupabaseBrowserClient } from "@/core/addons/supabase";
```

서버에서 도는 코드 (서버 쪽 코드를 어디에 두는지는 규칙 문서가 아직 정하지 않았다. 필요해지면 사용자와 먼저 정한다):

```ts
import { CreateSupabaseServerClient } from "@/core/addons/supabase/SupabaseServerClient";
```

Server Client는 browser barrel인 `index.ts`에서 내보내지 않는다. 브라우저 bundle과 서버 전용 `cookies()`
경계가 섞이지 않도록 직접 경로로 import한다.

## Auth를 붙일 때

기본 코드에는 로그인 방식, callback route와 session proxy가 없다. 사용자와 인증 방식을 확정한 뒤 추가한다.

- 브라우저 로그인 UI는 Panel/Section과 Controller/Action 규칙을 따른다.
- 실제 Supabase Auth 호출은 auth adapter에 둔다.
- callback route가 필요하면 Next.js가 정한 자리(`src/app/<경로>/route.ts`)에 얇은 진입점으로 둔다. 그 파일이 무엇을 가져올 수 있는지와 서버 쪽 처리 코드의 자리는 규칙 문서가 아직 정하지 않았다. 만들기 전에 사용자와 먼저 정한다.
- Server-side Auth를 쓰면 공식 Next.js SSR 가이드에 맞춰 cookie refresh proxy를 추가한다.
- 서버에서 권한 판정 시 저장된 session 값만 신뢰하지 말고 검증된 claims/user를 사용한다.
- Magic Link/OTP/OAuth redirect URL은 로컬과 배포 환경 모두 Dashboard allow list에 등록한다.

## 도메인 API 연결

1. migration과 RLS를 먼저 적용한다.
2. `generated/Database.types.ts`를 CLI 출력으로 교체한다.
3. `src/core/infra/<domain>/<Domain>Repository.ts`에 도메인 인터페이스를 둔다.
4. 같은 폴더의 `Supabase<Domain>Repository.ts`에서 Browser Client를 쓴다. Server Client를 쓰는 코드의 자리는 아직 정해지지 않았다 (위 "Client 선택").
5. Supabase 오류는 `ToSupabaseError()`로 변환한다.
6. Repository를 부르는 Manager를 만들고, Action이 그 Manager를 부른다. 그 Action은 Panel의 등록표에 올린다.
7. Client/Server 양쪽에서 같은 도메인 작업을 중복 구현하지 않도록 실행 위치를 먼저 정한다.

## 프로젝트별로 추가할 항목

- `proxy.ts` 또는 현재 Next.js 버전이 요구하는 session refresh 진입점
- Auth callback route
- 로그인 Panel. 로그인 상태를 화면보다 오래 들고 있어야 하면 보관형 Manager
- 도메인 Repository adapter
- migration/RLS/RPC
- 배포 환경변수와 redirect URL

## 배포할 때

- 배포 서비스의 환경변수에는 publishable 값만 등록한다.
- Supabase Auth redirect URL에 실제 배포 주소와 callback route를 등록한다. 로컬 주소와 따로 등록한다.
- 배포 환경이 여럿이면 환경마다 주소가 다르므로 redirect URL도 환경마다 등록한다.
- 배포 주소와 로컬 주소에서 각각 같은 CRUD/Auth 회귀 테스트를 반복한다.

## 공식 Next.js 참고

- SSR Client: https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs

