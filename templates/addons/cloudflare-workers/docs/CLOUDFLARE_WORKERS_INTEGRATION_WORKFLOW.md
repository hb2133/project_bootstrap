# Cloudflare Workers 직접 배포 절차

## 1. 목적

이 문서는 생성된 Node.js 프로젝트를 Git 공급자와 연결하지 않고 로컬에서 Cloudflare Worker로 직접
배포하는 절차를 정의합니다.

정식 흐름은 다음과 같습니다.

```text
로컬 프로젝트
→ vinext 호환성 검사와 Worker 빌드
→ Cloudflare 사용자 인증
→ Cloudflare Worker 생성 또는 갱신
→ 공개 endpoint 검증
```

Git 저장소의 존재 여부, remote, Organization, branch와 push 상태는 이 배포 흐름의 조건이 아닙니다.

## 2. 책임 분리

```text
Git 작업
- 소스 이력과 협업
- 저장소, branch, commit, push

Cloudflare 작업
- Workers 호환성 검사
- 현재 로컬 코드 빌드
- Worker 생성·갱신과 공개 응답 확인
```

Git 작업은 Cloudflare 설정을 변경하지 않고, Cloudflare 배포는 Git 저장소를 생성하거나 수정하지 않습니다.
Git, SVN 등의 형상관리를 사용하는 프로젝트에서는 두 작업의 독립성 때문에 저장소와 실제 배포본이
서로 다른 상태가 될 수 있습니다.

## 3. 배포 전 확인

1. 프로젝트의 `AGENTS.md`와 `AgentWorks/docs/INDEX.md`를 읽습니다.
2. `AgentWorks/docs/addons/cloudflare-workers/`의 문서를 읽습니다.
3. Worker 설정 파일의 Worker 이름을 확인합니다. 설정 파일의 이름과 형식은 vinext 버전이 정합니다.
4. `npm run lint`를 실행합니다.
5. `npm run cloudflare:verify`를 실행합니다.
6. 실제 credential이 코드, 문서, `.env` 예제에 없는지 확인합니다.

Git 상태는 참고 정보일 수 있지만, Git 저장소가 없거나 변경사항이 있다는 이유만으로 직접 배포를
차단하지 않습니다. 사용자가 현재 로컬 코드의 배포를 요청했다면 그 코드가 배포 대상입니다.
형상관리 시스템이 감지되면 현재 로컬 변경 사항과 동기화 상태를 확인해 배포 결과와 함께 알립니다.

## 4. 인증과 계정 확인

인증과 계정 확인은 vinext가 설치한 Cloudflare CLI의 로그인 · 계정 확인 명령으로 합니다.
어떤 CLI가 쓰이는지는 vinext 버전에 따라 다르므로 명령을 이 문서에 고정해 두지 않습니다.
설치된 CLI는 `package.json`에서, 명령의 이름은 그 CLI의 도움말에서 확인합니다.

로그인과 조회(계정 확인, 같은 이름의 Worker가 이미 있는지 보기)는 npm 스크립트가 없어서 CLI를 직접 부릅니다.
`AGENTS.md`가 Cloudflare CLI를 직접 부르지 말라고 한 것의 예외입니다. 점검, 빌드, 배포는 그대로
`npm run cloudflare:check`, `cloudflare:verify`, `cloudflare:deploy`로 합니다.

- 브라우저 인증은 배포하는 개발자의 Cloudflare 사용자로 수행합니다.
- 계정 확인 명령에서 의도한 계정 접근 권한을 확인합니다.
- 공용 계정 비밀번호나 개인 API Token을 프로젝트에 복사하지 않습니다.
- 인증이 이미 유효하면 반복 로그인하지 않습니다.

계정이 여러 개일 때:

- 로그인 하나로 여러 계정에 접근할 수 있으면 CLI가 어느 계정에 올릴지 정하지 못합니다.
  사전 점검(`cloudflare:verify`)은 통과해도 실제 배포는 계정이 여러 개라는 오류로 멈춥니다.
  오류 문구에 접근할 수 있는 계정의 이름과 ID가 나옵니다.
- 어느 계정에 올릴지는 사용자에게 확인합니다. 추측해서 고르지 않습니다.
- 정하는 방법은 둘입니다. 이름은 CLI의 오류 문구가 알려 줍니다.
  - 그 실행에만 정하기: 계정 ID를 환경 변수로 줍니다.
  - 프로젝트에 고정하기: Worker 설정 파일에 계정 ID를 넣습니다. 고정하지 않으면 다음 배포에서 같은 오류로 다시 멈춥니다.
- 이 문서를 쓸 때의 CLI에서는 환경 변수가 `CLOUDFLARE_ACCOUNT_ID`, 설정 파일(`cloudflare.config.ts`)의 항목이
  맨 위 단계의 `accountId`입니다. CLI가 바뀌면 이름도 바뀔 수 있으니 오류 문구를 먼저 봅니다.
- 계정 ID는 API Token 같은 자격 증명이 아니어서 설정 파일에 넣어 커밋할 수 있습니다. 고정할지는 사용자에게 확인합니다.

## 5. 실제 배포

```bash
npm run cloudflare:deploy
```

`cloudflare:deploy`는 vinext가 `package.json`에 넣은 `deploy:vinext`를 실행합니다. 빌드와 업로드를
그 명령이 맡고, 내부에서 쓰는 Cloudflare CLI도 그 명령이 고릅니다.

대상 Worker가 없으면 첫 배포에서 생성되고, 같은 이름이 있으면 갱신됩니다. GitHub App, Workers Builds,
repository connection 또는 CI/CD 구성을 만들지 않습니다.

이 프로젝트를 처음 배포할 때는, 올릴 계정에 같은 이름의 Worker가 이미 있는지 CLI에서 그 이름으로 직접 조회해 먼저 확인합니다.
Worker가 많은 계정에서는 목록 조회가 한 번에 일부만 돌려주므로, 목록에 없다는 것만으로는 없다고 보지 않습니다.
이미 있는데 이 프로젝트가 올린 것이 아니면 배포가 다른 프로젝트의 Worker를 덮어씁니다. 그때는 배포하지 않고
사용자에게 알립니다. 여러 프로젝트가 함께 쓰는 계정에서는 Worker 이름이 겹치기 쉽습니다.

## 6. 완료 검증

다음 조건을 모두 확인해야 완료입니다.

- lint 성공
- `cloudflare:verify` 성공
- 실제 `cloudflare:deploy` 성공
- 배포 명령이 배포 URL을 반환함
- 루트 URL이 HTTP 200을 반환함
- `/api/health`가 HTTP 200을 반환함
- health 응답이 고정된 응답과 같음 (`Runtime`은 `cloudflare-workers`). 배포본이 응답한다는 확인이다
- 유료 플랜, 결제수단, Zone, 사용자 지정 도메인, R2·D1·KV를 임의로 추가하지 않음

Git remote 또는 GitHub 저장소가 없어도 위 조건이 만족되면 Cloudflare 직접 배포는 완료입니다.

## 7. 보안과 비용 원칙

- API Token과 OAuth credential을 소스, 문서, 로그에 남기지 않습니다.
- 배포 대상 계정과 Worker 이름을 실행 직전에 확인합니다.
- 이 애드온은 결제수단 등록, 유료 플랜 가입, Zone 권한 변경을 수행하지 않습니다.
- R2, D1, KV와 사용자 지정 도메인은 별도 요구가 있을 때만 추가합니다.

## 8. 후속 작업

- GitHub 업로드가 필요하면 Cloudflare 배포와 별개의 작업으로 수행합니다.
- Git, SVN 등의 형상관리를 사용 중이고 배포한 변경 사항이 저장소에 반영되지 않았다면 사용자에게
  별도 commit, push 또는 SVN commit이 필요하다고 안내합니다.
- 사용자의 요청 없이 형상관리 설정을 바꾸거나 원격 저장소에 변경 사항을 업로드하지 않습니다.
- Worker 삭제가 필요하면 배포와 분리된 안전 확인 절차를 사용합니다.
- Git 자동 배포가 나중에 필요해져도 이 직접 배포 프로필의 기본 계약을 변경하지 않고 별도 선택 기능으로 추가합니다.
