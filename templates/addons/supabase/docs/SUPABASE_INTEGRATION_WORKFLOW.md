# Supabase Integration Workflow

## 1) 문서 역할

이 문서는 Supabase를 선택한 프로젝트에서 사람과 에이전트가 어떤 순서로 연동 작업을 진행할지 정의한다.
목표는 코드를 미리 많이 생성하는 것이 아니라, 외부 서비스 추가 과정에서 설계·CLI·코드·검증의 기준을 반복 가능하게 만드는 것이다.

이 문서는 특정 도메인 테이블, 로그인 방식, 배포 공급자를 미리 결정하지 않는다.

## 2) 이 프로젝트에 미리 들어 있는 것

- 플랫폼별 환경값 진입점
- 타입이 연결된 Supabase Client 생성기
- Supabase 오류 변환기
- 현재 사용자 조회와 로그아웃만 제공하는 최소 Auth Gateway
- CLI 생성 타입으로 교체할 `generated/Database.types.ts` 자리
- 플랫폼별 후속 연동 안내

미리 들어 있지 않은 것:

- Supabase 원격 프로젝트
- 실제 테이블, migration, RLS와 RPC
- 로그인 UI와 인증 방식
- 도메인 Repository와 그것을 부르는 Manager
- service role 기반 관리자 기능
- 배포 환경변수와 redirect URL

## 3) 기본 의존 방향

```text
Section event
-> Action (Panel Controller가 묶어 내놓은 것)
-> Domain Manager
-> Domain Repository interface
-> Supabase Repository adapter
-> src/core/addons/supabase
-> Supabase API
```

- Section은 Supabase Client, Repository, Manager를 직접 호출하지 않는다.
- Controller는 그 Panel의 상태와 Action을 관장한다. Manager는 부르지 않는다.
- Action은 Manager를 부른다. `core/infra`의 Repository와 `core/addons/supabase`의 코드(Client, Auth Gateway)는 직접 부르지 않는다.
- 화면 쪽에서 Repository를 부르는 것은 Manager다. 호출이 하나뿐이어도 외부 연동형 Manager를 만든다 (규칙 문서의 Manager 규칙).
- `core/addons/supabase`는 환경, Client, 오류, 인증 기반만 소유한다.
- 애드온의 연동 코드(Repository 계약, adapter, 그 타입)는 `src/core/infra/<domain>/` 안에 모아 둔다.
- `core/addons/supabase`는 Panel이나 특정 도메인 Manager를 역참조하지 않는다.
- 모든 테이블 책임을 모은 `SupabaseManager`를 두지 않는다. Manager는 도메인 책임으로 나눈다.

## 4) 사람과 에이전트의 표준 작업 절차

### 단계 1. 로컬 MVP를 먼저 완성한다

- 디자인과 Panel/Section 흐름을 로컬 데이터로 완성한다.
- 저장, 수정, 삭제, 빈 상태와 오류 상태를 확인한다.
- 아직 원격 DB를 붙이지 않아도 사용자가 기능을 직접 검토할 수 있어야 한다.

사용자 확인:

- 화면과 기능 흐름이 의도와 일치하는가?
- 원격 저장이 정말 필요한 데이터는 무엇인가?
- 한 사용자 전용인지 여러 사용자 데이터인지?

### 단계 2. CLI와 로컬 환경을 점검한다

```bash
npx supabase --version
```

- 사용 가능한 CLI가 있으면 재설치하지 않는다.
- 로그인이나 토큰이 필요할 때만 사용자에게 브라우저 인증을 요청한다.
- 프로젝트 생성 전에 현재 로컬 변경과 테스트 상태를 기록한다.

### 단계 3. 사용자와 데이터 계약을 먼저 작성한다

테이블마다 다음 항목을 합의한다.

- 테이블의 책임과 보관 대상
- 기본 키와 사용자 소유권 컬럼
- 관계와 삭제 정책
- 반복 데이터와 이벤트 데이터의 분리
- 날짜, 시간대와 중복 허용 여부
- 읽기·쓰기·수정·삭제 권한
- 데이터가 없다는 의미와 별도 상태 row의 필요성
- 예상 데이터량과 보관 기간

Auth를 쓸 경우 추가 합의:

- 이메일/비밀번호, Magic Link, OTP, OAuth 중 어떤 방식인가?
- 새 브라우저·확장 프로그램·데스크톱 callback은 어떻게 돌아오는가?
- 이메일 공급자와 발송 한도는 테스트 목적에 적합한가?
- 한 사용자용 프로젝트에서도 Auth가 실제로 필요한가?

### 단계 4. Supabase 프로젝트와 migration 기반을 만든다

```bash
npx supabase login
npx supabase init
npx supabase link --project-ref <PROJECT_REF>
npx supabase migration new <migration_name>
```

- 원격 프로젝트 생성과 조직/리전/요금제 선택은 사용자 범위 안에서 수행한다.
- 스키마 변경은 SQL migration으로 남긴다.
- 대시보드에서 임시 수정했다면 같은 내용을 migration으로 수렴시킨다.
- 사용자 소유 데이터 테이블은 RLS와 정책을 같은 작업에서 설계한다.
- 완료 후 Supabase Dashboard URL과 주요 테이블 위치를 사용자에게 제공한다.

### 단계 5. migration을 검토하고 적용한다

```bash
npx supabase db push
```

적용 전 확인:

- destructive SQL이 포함되어 있는가?
- 사용자 ID 외래키와 cascade 정책이 의도와 맞는가?
- unique/index가 실제 조회 패턴과 맞는가?
- 익명 키로 다른 사용자의 row를 읽거나 수정할 수 없는가?
- RPC를 쓴다면 권한과 `security definer` 범위를 검토했는가?

### 단계 6. DB 타입을 생성한다

```bash
npx supabase gen types typescript --project-id <PROJECT_REF> --schema public > src/core/addons/supabase/generated/Database.types.ts
```

- `Database.types.ts`는 CLI 생성 파일이며 수동 편집하지 않는다.
- migration 변경 후 타입을 다시 생성한다.
- 타입 생성 전의 placeholder는 실제 테이블 쿼리를 의도적으로 허용하지 않는다.

### 단계 7. 도메인 Repository를 연결한다

권장 구조:

```text
src/managers/<manager_name>/          # Repository를 부르는 Manager
├─ <ManagerName>.ts
└─ <ManagerName>Types.ts

src/core/infra/<domain>/
├─ <Domain>Repository.ts
├─ Local<Domain>Repository.ts
└─ Supabase<Domain>Repository.ts
```

Repository 인터페이스는 도메인 타입으로 표현한다. Supabase 응답 타입과 테이블 이름은 Supabase adapter
안에서만 다룬다. 기존 로컬 Repository가 있으면 즉시 삭제하지 말고 전환 검증과 fallback에 활용한다.
도메인 타입은 Repository 계약과 같은 폴더(`src/core/infra/<domain>/`)에 둔다. Manager의 `Types` 파일에 두면 `core`가 Manager를 가져오게 된다. Controller, Action, Panel의 `Types`는 이 타입을 직접 가져오지 않는다. Manager가 `<ManagerName>Types.ts`에 선언해 내놓는 자료형을 쓴다.

개념 예시 (`GetPlatformSupabaseClient`는 자리 표시다. 플랫폼 안내서에 적힌 Client 함수로 바꿔 쓴다):

```ts
export class SupabaseItemRepository implements ItemRepository
{
    public async List(): Promise<Item[]>
    {
        const Supabase = GetPlatformSupabaseClient();
        const { data, error } = await Supabase
            .from("items")
            .select("id, title, created_at");

        if(error !== null)
        {
            throw ToSupabaseError("Items.List", error);
        }

        return data.map(MapItemRowToDomain);
    }
}
```

실제 이름과 경로는 프로젝트 도메인에 맞춰 바꾼다. 이 예시를 `core/addons/supabase`에 넣지 않는다.

### 단계 8. 인증은 데이터 연결과 별도로 확정한다

기본 Auth Gateway는 현재 사용자 조회와 로그아웃만 제공한다. 로그인 방식이 확정되면 다음을 별도 구현한다.

- 로그인 요청 Action과 그것이 부르는 Manager
- callback 또는 deep-link 처리
- session refresh와 저장소
- 인증 실패 UI와 재시도
- redirect allow list
- provider rate limit과 실제 이메일 공급자

service role key는 브라우저나 클라이언트에 배포되는 코드에 절대 넣지 않는다. 클라이언트는 publishable key와
사용자 JWT를 사용하고, 데이터 권한은 RLS로 제한한다.

### 단계 9. 세 층으로 검증한다

코드/CLI 확인:

- lint, TypeScript, build
- migration 상태와 생성 타입
- 정상 CRUD, 빈 결과, 네트워크 오류, 중복 요청
- 로그인/로그아웃과 세션 복구

Supabase Dashboard 확인:

- 테이블 row가 의도한 형태로 저장되는가?
- 사용자 ID와 관계가 맞는가?
- Auth user/session이 예상대로 생성되는가?
- 로그에 RLS, rate limit, callback 오류가 남는가?

사용자 직접 확인:

- 사용자가 대시보드의 Table Editor/Auth/Logs에서 결과를 직접 찾을 수 있는가?
- 다른 컴퓨터나 새 실행 환경에서 같은 계정 데이터가 보이는가?
- 로그아웃 후 데이터가 노출되지 않는가?
- 개발 실행과 배포용 빌드에서 각각 동작하는가?

### 단계 10. 배포 연결은 로컬 연동 완료 후 진행한다

- Git에 검증된 코드와 migration을 커밋한다.
- 배포용 빌드와 배포 환경에는 publishable 환경값만 넣는다.
- Supabase Auth redirect URL에는 배포된 앱이 실제로 쓰는 callback을 등록한다.
- 개발용과 배포용 환경값을 구분한다.
- 배포 후 같은 CRUD/Auth 회귀 테스트를 반복한다.

## 5) 변경과 롤백 원칙

- 스키마 변경은 새 migration으로 전진 수정한다.
- 원격에 적용된 migration 파일을 몰래 고쳐 이력을 바꾸지 않는다.
- 데이터 삭제나 컬럼 변환은 적용 전 사용자에게 대상과 복구 가능성을 알린다.
- 로컬 Repository를 제거하기 전에 원격 저장의 정상·오류·오프라인 동작을 확인한다.
- 문제가 생기면 UI, 도메인 Repository, Supabase adapter, RLS/DB 중 어느 계층 문제인지 분리한다.

## 6) 완료 기준

- 사용자와 합의한 데이터 모델과 권한이 문서 또는 WorkDocs에 남아 있다.
- migration과 원격 스키마가 일치한다.
- 생성 DB 타입과 코드가 일치한다.
- Panel/Section 경계를 지키며 Repository를 통해 API가 연결된다.
- 대시보드 URL과 확인 위치가 사용자에게 제공된다.
- 사용자가 실제 저장 row와 Auth/로그 상태를 직접 확인했다.
- 로컬, 배포 또는 대상 플랫폼 빌드에서 회귀 테스트가 끝났다.

## 7) 공식 참고 자료

- Supabase JavaScript Client 초기화: https://supabase.com/docs/reference/javascript/initializing
- Supabase Auth와 session storage: https://supabase.com/docs/reference/javascript/auth
- TypeScript 타입 생성: https://supabase.com/docs/guides/api/rest/generating-types
- Auth redirect URL: https://supabase.com/docs/guides/auth/redirect-urls
