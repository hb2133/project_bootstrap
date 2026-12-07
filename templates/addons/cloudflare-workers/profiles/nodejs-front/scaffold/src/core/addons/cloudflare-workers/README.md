# Cloudflare Workers Runtime Boundary

이 폴더는 Cloudflare binding처럼 Workers에 종속되는 기반 코드를 격리하는 위치입니다.

- 이 프로젝트의 Cloudflare 배포는 Git 저장소나 Git 공급자 연결을 요구하지 않습니다.
- 최초 사용자는 vinext가 설치한 Cloudflare CLI로 인증합니다.
- `npm run cloudflare:check`로 빌드 없이 호환성과 배포 사전 점검을 확인합니다.
- `npm run cloudflare:verify`로 호환성·빌드·업로드 dry-run을 확인합니다.
- `npm run cloudflare:deploy`는 현재 로컬 프로젝트를 Worker로 생성하거나 갱신합니다.
- Git, SVN 등의 형상관리를 사용한다면 배포한 로컬 변경 사항의 별도 동기화 필요 여부를 확인합니다.
- 직접 배포는 형상관리 commit이나 원격 업로드를 자동으로 수행하지 않습니다.
- `GET /api/health`는 실제 배포가 기동됐는지 확인하는 고정 응답 계약입니다.
- Panel, Section, Controller에서 Cloudflare binding을 직접 사용하지 않습니다.
- 서버 컴포넌트, Route Handler, Server Action 등 서버 실행 경계에서만 binding을 읽습니다.
- 도메인 코드는 Repository 계약을 사용합니다. 계약과 R2·D1·KV 구현체는 `src/core/infra/<domain>/`에 모아 두고, 이 폴더에는 binding을 읽는 공통 기반만 둡니다.
- Workers의 로컬 파일시스템을 영구 저장소로 사용하지 않습니다.
- API Token과 secret은 소스 코드나 `.env` 예제에 실제 값으로 기록하지 않습니다.

자세한 준비·검증·배포 절차는 `AgentWorks/docs/addons/cloudflare-workers/` 문서를 확인합니다.

프로젝트의 런타임 코드와 배포 인증을 분리합니다. GitHub App, Organization, branch 또는 remote는
Cloudflare 직접 배포의 전제 조건이 아닙니다.
