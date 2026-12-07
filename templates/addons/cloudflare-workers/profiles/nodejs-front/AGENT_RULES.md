- 이 프로젝트에는 빌드 도구가 둘 있다. 평소 개발과 `npm run build`는 Next.js가, Cloudflare용 빌드와 배포는 vinext가 한다.
- 타입 검사는 `npm run typecheck`로 한다. `npx tsc --noEmit`를 직접 돌리지 않는다.
  vinext 빌드가 `.next/types/routes.d.ts`를 자기 형식으로 덮어쓰기 때문에, 직접 돌리면 작성한 코드와 무관한 오류가
  `.next/types/validator.ts`에서 난다. `npm run typecheck`는 Next.js의 타입을 먼저 다시 만든 뒤 검사한다.
- `.next/` 아래의 파일은 자동으로 만들어지는 파일이다. 거기서 오류가 나도 직접 고치지 않는다.
- Cloudflare 점검, 빌드 확인, 배포는 `npm run cloudflare:check`, `npm run cloudflare:verify`, `npm run cloudflare:deploy`로 한다.
  Cloudflare CLI나 vinext를 직접 부르지 않는다. 어떤 CLI가 쓰이는지는 vinext 버전에 따라 다르다.
  로그인과 조회는 예외다. 조회는 읽기만 하는 확인이다: 계정 확인, 같은 이름의 Worker가 이미 있는지 보기.
  이 둘은 npm 스크립트가 없어서 CLI를 직접 부른다.
  방법은 `AgentWorks/docs/addons/cloudflare-workers/CLOUDFLARE_WORKERS_INTEGRATION_WORKFLOW.md`의 4절과 5절에 있다.
- Cloudflare에 올리는 코드를 고쳤으면 `npm run cloudflare:verify`를 통과시킨다. 개발 서버(`npm run dev`)에서 되는 것이
  vinext 빌드에서도 된다는 보장은 없다.
- 실제 배포(`npm run cloudflare:deploy`)는 사용자가 요청했을 때만 한다.
- `next.config.ts`의 `cacheComponents`와 `partialPrefetching`은 만들 때 꺼 두었다. 켜면 Cloudflare 사전 점검과 배포가 캐시 저장소를 요구하며 멈춘다.
  사용자의 요청 없이 켜지 않는다. 이유와 켜는 방법은 `AgentWorks/docs/addons/cloudflare-workers/CLOUDFLARE_WORKERS_NODEJS_GUIDE.md`의 1절에 있다.
- 서버 쪽 코드는 Cloudflare Worker에서 돈다. Worker를 거치는 요청(페이지와 화면 이동, Route Handler, Server Action)은 모두 계정의 요청 수에 들어간다.
  한도와 요금은 계정의 Workers 플랜이 정한다. 무료 플랜은 같은 계정의 모든 Worker가 하루 한도를 함께 쓰고, 넘으면 UTC 자정까지 그 계정의 Worker가 모두 Error 1027로 막힌다.
  유료 플랜은 하루 한도 없이 한 달 포함량을 넘는 만큼 요금이 붙는다. 코드는 플랜과 상관없이 요청을 아껴 짜고, 특정 플랜에 맞춰 간격이나 방식을 정하지 않는다.
- 정해진 간격으로 서버를 부르는 코드(폴링: `setInterval`이나 되풀이하는 `setTimeout` 안에서 fetch, Server Action, `router.refresh()`를 부르는 것,
  데이터 라이브러리의 `refetchInterval`이나 `refreshInterval`)는 넣거나 간격을 줄이기 전에 사용자에게 확인받는다.
  확인할 때 하루 요청 수를 셈해 알린다: 하루 종일 열어 둔 화면(브라우저 탭) 하나가 86,400 ÷ 간격(초)번이다. 1초 간격이면 하루 86,400번이다.
  계정의 Workers 플랜을 알면 그 플랜의 한도나 요금에 비추어 함께 알린다. 사용자가 간격까지 정해 요청했으면 셈한 수를 알리고 그대로 진행한다.
- 기본은 사용자의 동작(화면을 열 때 포함)이 있을 때만 부르는 것이다. 주기적으로 불러야 하면 화면이 보일 때만 부르고, 간격을 넓게 잡고, 바뀐 것이 없으면 간격을 늘린다.
  실시간 갱신(WebSocket 등)이 꼭 필요하면 방식과 비용을 사용자와 정한다.
  셈하는 법, 한도, 방법마다의 요청 수는 `AgentWorks/docs/addons/cloudflare-workers/CLOUDFLARE_WORKERS_NODEJS_GUIDE.md`의 9절에 있다.
- 배포할 때는 올릴 계정의 Workers 플랜(무료인지 유료인지)도 확인한다. 확인할 수 없으면 사용자에게 묻는다. 추측하지 않는다.
