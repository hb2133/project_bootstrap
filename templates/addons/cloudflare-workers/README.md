# Cloudflare Workers Add-on

이 애드온은 `nodejs-front` 전용이다.

프레임워크 초기화와 함께 선택하면 공식 `vinext` 초기화를 실행해 기존 Next.js 개발 명령을 유지하면서
Cloudflare Workers용 코드, 검증 명령과 직접 배포 명령을 추가한다. Git 저장소나 원격 저장소 연결은
전제하지 않는다. 유료 리소스가 필요한 캐시와 이미지 최적화는 기본으로 구성하지 않는다.

현재 React 버전과 동일한 `react-server-dom-webpack`을 먼저 고정해 vinext 초기화 중 npm이 서로 다른
React 버전을 선택하지 않도록 한다.

생성 결과에는 다음 항목이 포함된다.

- vinext와 Cloudflare Workers 실행환경 설정
- `cloudflare:check`, `cloudflare:verify`, `cloudflare:deploy` 고정 명령
- 생성 직후 배포 상태를 확인할 수 있는 `GET /api/health`
- `src/core/addons/cloudflare-workers/` 런타임 경계 안내
- `AgentWorks/docs/addons/cloudflare-workers/` 공통 절차와 Node.js 전용 안내서

Cloudflare 계정 토큰과 비밀값은 템플릿에 포함하지 않는다. 사용자는 자기 Cloudflare 계정으로
인증한 뒤 로컬 프로젝트를 직접 배포한다. Git 사용 여부와 Cloudflare 배포는 독립적이다.
프로젝트가 Git, SVN 등의 형상관리를 사용한다면 직접 배포가 저장소를 자동으로 갱신하지 않는다는 점을
사용자에게 안내하고, 배포한 변경 사항의 별도 동기화가 필요한지 확인한다.
