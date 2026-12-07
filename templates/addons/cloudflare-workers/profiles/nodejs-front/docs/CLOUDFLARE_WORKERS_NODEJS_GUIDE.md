# Cloudflare Workers Node.js 안내서

## 1. 생성되는 구성

프레임워크 초기화를 켜고 만든 프로젝트는 Next.js 프로젝트를 만든 뒤, 그때의 React 버전에 맞춰 다음 초기화를 실행해 둔 상태입니다.
프레임워크 초기화 없이 만든 프로젝트에는 `src/app/api/health/route.ts`와 `src/core/addons/cloudflare-workers/`만 들어 있습니다. 아래 초기화, `package.json`의 `cloudflare:*` 스크립트 셋, `next.config.ts`에서 두 옵션을 빼는 일, `vite.config.ts`에 Tailwind 플러그인을 넣는 일(아래 Tailwind 항목의 조건일 때), 빌드 결과물 폴더를 ESLint에서 빼는 일, `tsconfig.json`의 `include`에 binding의 타입 경로를 넣는 일은 되어 있지 않습니다. 이 문서의 절차보다 먼저 갖춥니다. 스크립트의 내용은 이 절의 아래쪽에 적혀 있습니다.

```bash
npm install --save-exact react-server-dom-webpack@<현재 React 버전>
npx --yes vinext@latest init --platform=cloudflare --cdn-cache=none --data-cache=none --image-optimization=none
```

생성 결과에는 다음 항목이 포함됩니다.

- `vite.config.ts`, Worker 설정 파일과 vinext 의존성
- `npm run cloudflare:check`: 호환성 검사와 배포 사전 점검(dry-run). 빌드하지 않고 파일도 남기지 않는다
- `npm run cloudflare:verify`: 호환성 검사, 빌드, 배포 사전 점검(dry-run)
- `npm run cloudflare:deploy`: 현재 로컬 프로젝트의 실제 Worker 배포
- `GET /api/health`: 배포본이 응답하는지 확인하는 endpoint (고정된 응답)
- `src/core/addons/cloudflare-workers/WorkerHealth.ts`: 최소 런타임 계약과 확장 시작점

`cloudflare:verify`와 `cloudflare:deploy`는 vinext가 초기화하면서 `package.json`에 넣은 `build:vinext`,
`deploy:vinext`를 부릅니다. Worker 설정 파일의 이름과 형식, 내부에서 쓰는 Cloudflare CLI는 vinext 버전이
정하므로 이 문서와 명령에 고정해 두지 않습니다. 실제로 무엇이 설치됐는지는 프로젝트 루트의 설정 파일과
`package.json`에서 확인합니다.

이 구성은 Git 저장소, Git remote, GitHub Organization, GitHub App 또는 특정 브랜치를 요구하지 않습니다.

`package.json`에 들어가는 스크립트 셋은 다음과 같습니다.

```json
"cloudflare:check": "vinext check && npm run deploy:vinext -- --dry-run",
"cloudflare:verify": "vinext check && npm run build:vinext && npm run deploy:vinext -- --dry-run && next typegen",
"cloudflare:deploy": "npm run deploy:vinext && next typegen"
```

### Next.js의 캐시 기능은 꺼 두었습니다

- Next.js는 새 프로젝트의 `next.config.ts`에 `cacheComponents`와 `partialPrefetching`을 켜 둡니다.
  페이지에서 바뀌지 않는 부분을 미리 만들어 저장해 두었다가 바로 보여주는 기능입니다.
- 프레임워크 초기화를 켜고 만든 프로젝트에서는 그 두 줄을 빼 두었습니다. 이 구성은 Cloudflare 쪽 캐시 저장소 없이 올리는데, 그 기능이 켜져 있으면
  배포 도구가 캐시 저장소(KV) 설정을 요구하면서 사전 점검과 배포를 거절하기 때문입니다.
- 꺼도 앱의 동작은 같습니다. 방문자가 많은 공개 페이지에서 얻는 속도 이점만 없습니다.
- 켜려면 두 줄을 `next.config.ts`에 다시 넣고, 배포 도구가 알려 주는 대로 캐시 저장소를 연결합니다.
  두 옵션은 함께 켜고 함께 끕니다. 하나만 켜면 빌드가 실패합니다.
  캐시 저장소를 새로 만드는 일이므로 사용자의 요청이 있을 때만 합니다.

### Tailwind는 두 빌드에 각각 연결해 두었습니다

- 이 프로젝트에는 빌드 도구가 둘 있습니다. 평소 개발과 `npm run build`는 Next.js가, Cloudflare용 빌드와 배포는 vinext가 합니다.
- Tailwind는 빌드마다 따로 연결됩니다. Next.js 쪽은 `next.config.ts`의 로더가 처리합니다. vinext 쪽은 vinext가 초기화할 때 만든 PostCSS 설정(`postcss.config.mjs`)이나
  `vite.config.ts`의 Tailwind 플러그인(`@tailwindcss/vite`)이 처리합니다. 어느 쪽인지는 그때의 vinext 버전이 정합니다.
  프레임워크 초기화를 켜고 만든 프로젝트에서는, vinext 쪽 PostCSS 연결(`@tailwindcss/postcss`)이 없고 Next.js가 Tailwind를 그 로더로만 연결해 둔 경우에만 vinext 쪽 플러그인을 넣어 두었습니다.
  실제로 어느 쪽으로 연결됐는지는 `postcss.config.mjs`와 `vite.config.ts`에서 확인합니다.
- 한쪽을 지우면 그 빌드에서만 Tailwind 클래스의 스타일이 빠집니다. 빌드와 사전 점검은 성공으로 끝나므로,
  스타일을 고친 뒤 배포하기 전에 vinext 쪽 화면(`npm run dev:vinext`)에서 한 번 확인합니다.

### binding의 타입을 타입 검사에 넣어 두었습니다

- binding(R2, D1, KV 등)의 타입은 Worker 설정 파일에 적은 내용에서 나오고, 그 타입을 읽는 파일이 `.cloudflare/types/`에 만들어집니다. `cloudflare:workers`에서 가져오는 `env`도 이 타입으로 검사됩니다.
- 프레임워크 초기화를 켜고 만든 프로젝트에서는 `tsconfig.json`의 `include`에 `.cloudflare/types/**/*.ts`를 넣어 두었습니다. 빼면 binding을 쓰는 코드에서 `npm run typecheck`가 실패합니다.
- 이 폴더는 vinext의 개발 서버나 빌드를 돌릴 때(`npm run dev:vinext`, `npm run build:vinext`, `npm run cloudflare:verify`) 생기고 Git에 올라가지 않습니다. `npm run cloudflare:check`로는 생기지 않습니다.
  폴더가 없으면 binding을 처음 쓰기 전에, 그리고 프로젝트를 새로 받은 뒤에 이 가운데 하나를 한 번 돌린 다음 타입 검사를 합니다.

## 2. 최초 인증

배포할 개발자는 자기 Cloudflare 사용자로 한 번 인증합니다. 인증과 계정 확인은 vinext가 설치한
Cloudflare CLI의 로그인 · 계정 확인 명령으로 합니다.

의도한 Cloudflare 계정에 접근할 수 있는지 확인합니다. 프로젝트나 문서에 API Token,
비밀번호 또는 OAuth 자격 증명을 기록하지 않습니다.

로그인 하나로 여러 계정에 접근할 수 있으면 어느 계정에 올릴지 정해야 합니다. 정하지 않으면 실제 배포가
멈춥니다. 방법은 `CLOUDFLARE_WORKERS_INTEGRATION_WORKFLOW.md`의 4절에 있습니다.

## 3. 로컬 검증

```bash
npm run lint
npm run cloudflare:verify
```

`cloudflare:verify`는 배포 명령을 dry-run으로만 부르므로 원격 Worker를 생성하거나
갱신하지 않습니다. vinext가 만드는 빌드 결과물 폴더는 `.gitignore`와 ESLint 검사 대상에서 제외되어 있습니다.

타입 검사는 `npm run typecheck`로 합니다. `npx tsc --noEmit`를 직접 돌리지 않습니다.

vinext 빌드는 `.next/types/routes.d.ts`를 자기 형식으로 다시 씁니다. 그 상태에서 `npx tsc --noEmit`를 직접 돌리면
Next.js가 만든 `.next/types/validator.ts`와 맞지 않아, 작성한 코드와 무관한 오류가 납니다.

- `npm run typecheck`는 Next.js의 타입을 먼저 다시 만든 뒤(`next typegen`) 검사하므로 항상 통과합니다.
- `cloudflare:verify`와 `cloudflare:deploy`는 끝날 때 Next.js의 타입을 되돌려 놓습니다.
- `build:vinext`나 `dev:vinext`를 직접 돌린 뒤에는 타입이 vinext 것으로 바뀐 상태입니다.
- `npm run build`(Next.js 빌드)의 타입 검사는 이 영향을 받지 않습니다.

## 4. 직접 배포

```bash
npm run cloudflare:deploy
```

명령은 vinext Worker 빌드를 만든 뒤 현재 로컬 결과물을 업로드합니다. Worker 설정 파일에 적힌
이름과 같은 Worker가 없으면 생성하고, 이미 있으면 새 버전으로 갱신합니다.

이 작업은 Git 상태를 읽거나 변경하지 않습니다. 프로젝트가 Git 저장소가 아니어도 배포할 수 있고,
Git에 아직 push하지 않은 로컬 코드도 배포할 수 있습니다.

배포 전에 다음 항목을 직접 확인합니다.

- Worker 설정 파일의 Worker 이름이 의도한 대상인지
- CLI의 계정 확인 명령이 의도한 계정을 표시하는지
- 접근할 수 있는 계정이 여러 개라면 올릴 계정을 정했는지
- 처음 배포라면 올릴 계정에 같은 이름의 Worker가 이미 있지 않은지 (있으면 그 Worker를 덮어쓴다)
- secret이나 로컬 전용 설정이 소스에 하드코딩되지 않았는지
- 유료 리소스나 Zone 설정을 새로 요구하지 않는지
- 올릴 계정의 Workers 플랜이 무료인지 유료인지 (확인할 수 없으면 사용자에게 묻습니다. 한도와 요금은 9절)

## 5. 배포 확인

배포 명령이 출력한 `*.workers.dev` 주소를 열어 루트 페이지를 확인합니다. 이어서 아래 endpoint가
HTTP 200과 고정 JSON을 반환하는지 확인합니다.

```text
https://<worker-name>.<account-subdomain>.workers.dev/api/health
```

```json
{
  "Status": "ok",
  "Runtime": "cloudflare-workers",
  "Profile": "cloudflare-direct"
}
```

## 6. Git과의 독립성

- Git 작업은 저장소 생성, 협업, 브랜치와 이력 관리를 담당합니다.
- Cloudflare 작업은 현재 로컬 프로젝트의 빌드와 Worker 업로드를 담당합니다.
- Git push는 이 프로필에서 자동 배포를 뜻하지 않습니다.
- Cloudflare 배포는 Git remote를 생성하거나 commit 또는 push하지 않습니다.
- 두 작업은 어느 순서로 실행해도 되며 한쪽의 완료가 다른 쪽의 전제 조건이 아닙니다.

## 7. 형상관리 동기화 안내

프로젝트가 Git, SVN 등의 형상관리 시스템을 사용한다면 Cloudflare에 배포한 로컬 변경 사항이 저장소에도
반영되어 있는지 별도로 확인합니다. 직접 배포는 commit, push 또는 SVN commit을 자동으로 수행하지
않으므로, 저장소와 배포본이 서로 다른 상태가 될 수 있습니다.

- 배포 전후에 현재 로컬 변경 사항과 형상관리 상태를 확인합니다.
- 배포한 변경 사항이 원격 저장소에 반영되지 않았다면 사용자에게 별도 동기화가 필요하다고 안내합니다.
- 사용자가 함께 요청하지 않은 commit, push 또는 SVN commit을 임의로 수행하지 않습니다.
- 형상관리를 사용하지 않는 프로젝트는 이 확인 때문에 배포를 차단하지 않습니다.

## 8. Workers 런타임 확장

- 로컬 파일은 배포 간 영구 저장소로 사용하지 않습니다.
- R2, D1, KV는 실제 기능 요구가 생긴 뒤 필요한 binding만 추가합니다.
- binding은 서버 컴포넌트, Route Handler 또는 Server Action 같은 서버 경계에서 접근합니다.
- binding을 담은 `cloudflare:workers`는 Workers에만 있는 모듈입니다. 파일 맨 위에서 import하면 Node.js에서 도는 `npm run build`(Next.js)가 이 모듈을 찾지 못해 실패합니다.
  쓰는 함수 안에서 `const { env } = await import("cloudflare:workers");`로 가져옵니다.
- binding을 쓰는 코드는 vinext 쪽(`npm run dev:vinext`)에서 확인합니다. Next.js 쪽(`npm run dev`)은 Node.js에서 돌아 binding을 쓰는 요청이 실패합니다.
- UI는 `Panel / Section -> Action -> Manager -> Repository contract -> Cloudflare adapter`
  경계를 따릅니다.
- 사용자 지정 도메인, 캐시 backend와 이미지 최적화는 비용과 운영 요구를 확인한 뒤 설정합니다.

## 9. 요청 수와 Workers 플랜

화면이 서버를 부르는 방식에 따라 하루 요청 수가 크게 달라집니다. 하루 종일 열어 둔 화면 하나의 1초 폴링은 하루 86,400건입니다.
코드는 플랜과 상관없이 요청을 아껴 짜고, 특정 플랜에 맞춰 간격이나 방식을 정하지 않습니다. 서버를 부르는 코드를 짜기 전에 하루 요청 수를 셈합니다.

### 무엇이 세어지나

- 페이지와 화면 이동(`<Link>`의 미리 받기 포함), Route Handler, Server Action처럼 Worker를 거치는 요청은 모두 계정의 Worker 요청 수에 들어갑니다.
- 정적 파일(빌드된 JS, CSS, 이미지 같은 assets)의 요청은 세지 않습니다. 다만 Worker 설정에서 캐시를 켜거나 정적 파일을 Worker가 먼저 받게 한 경로는 셉니다.
- 한도와 요금은 계정의 Workers 플랜이 정합니다. 어느 플랜인지는 배포할 때 확인합니다(4절). 이 문서를 쓸 때는 다음과 같고, 지금 것은 공식 문서에서 확인합니다.
  - 무료 플랜: 계정 하나에 하루 100,000건(같은 계정의 모든 Worker 합계)이고, UTC 자정(한국 시간 오전 9시)에 다시 셉니다.
    넘으면 다시 셀 때까지 Cloudflare가 그 계정의 Worker를 돌리지 않고 Error 1027을 돌려줍니다. 하루 종일 열어 둔 화면 하나의 1초 폴링이 이 한도의 86%입니다.
  - 유료 플랜: 하루 한도는 없고, 한 달 포함량을 넘는 만큼 요금이 붙습니다.
  - 한도: https://developers.cloudflare.com/workers/platform/limits/
  - 요금: https://developers.cloudflare.com/workers/platform/pricing/
- 쓴 양은 Cloudflare 대시보드에서 계정 전체의 요청 수와 Worker마다의 요청 수(Metrics)로 봅니다.

### 하루 요청 수 셈하기

하루 종일 열어 둔 화면 수 × 86,400 ÷ 간격(초)

| 간격 | 화면 하나의 하루 요청 수 |
| --- | --- |
| 1초 | 86,400 |
| 10초 | 8,640 |
| 1분 | 1,440 |
| 5분 | 288 |

화면 수는 하루 종일 열어 둔 브라우저 탭의 수입니다. 사용자 한 명이 탭을 여러 개 열면 그만큼 늘어납니다.

### 화면을 최신으로 두는 방법

위에서부터 고릅니다. 아래로 갈수록 만들 것과 사용자와 정할 것이 늘어납니다.

1. 사용자가 동작했을 때만 부릅니다. 보내기, 새로고침 버튼, 화면을 열 때.
2. 주기적으로 불러야 하면 화면이 보일 때만 부릅니다(`document.visibilityState`가 `visible`일 때). 숨은 탭에서는 멈춥니다.
   간격은 기능이 견딜 수 있는 만큼 넓게 잡고, 바뀐 것이 없으면 간격을 늘립니다. 한 화면에서 여러 곳이 따로 부르지 않고 한 번에 받습니다.
3. 실시간 갱신이 꼭 필요하면 연결을 이어 두는 방식(WebSocket 등)을 사용자와 정합니다. Worker로 여는 WebSocket은 연결을 만들 때 요청 하나로 셉니다.
   여러 화면에 같은 변경을 보내려면 Durable Objects가 필요하고, 무료 플랜에서는 Durable Objects에도 하루 요청 한도와 사용 시간 한도가 따로 있습니다.
   들어오는 WebSocket 메시지도 하나하나 요청으로 세고, WebSocket Hibernation API를 쓰지 않으면 연결이 열린 내내 사용 시간이 듭니다.
   새 리소스를 만들고 Worker 설정을 바꾸는 일이므로 사용자와 정한 뒤에 합니다.

정해진 간격으로 서버를 부르는 코드를 넣거나 간격을 줄일 때는, 셈한 하루 요청 수를 먼저 사용자에게 알리고 확인받습니다.
계정의 Workers 플랜을 알면 그 플랜의 한도나 요금에 비추어 함께 알립니다. 사용자가 간격까지 정해 요청했으면 셈한 수를 알리고 그대로 진행합니다.

## 10. 제거

배포와 삭제는 별도 작업으로 취급합니다. Worker 삭제가 필요하면 정확한 Worker 이름과 계정을 다시
확인한 뒤 별도의 안전 절차를 사용합니다. 프로젝트 생성이나 일반 배포 명령은 기존 Worker를 자동으로
삭제하지 않습니다.
