# 샌드박스 검사

make로 만든 설치본(Setup.exe)을 깨끗한 Windows Sandbox에 설치하고, 도구(Node.js, Git, Flutter SDK)의 설치와 지우기를 실제로 돌려 본다.
그 도구로 다섯 타입의 프로젝트를 하나씩 실제로 만들어, 지금의 최신 판으로도 생성이 끝까지 되는지 본다.
화면은 winapp CLI로 누르고, 명령은 설치본의 `project-bootstrap.cmd`로 부른다. 끝나면 단계마다 PASS/FAIL을 센다.

`npm run test:engine`처럼 매번 돌리는 테스트가 아니다. 한 번에 20분쯤 걸리고 도구와 패키지를 공식 배포처에서 실제로 받는다 (Flutter SDK만 1GB가 넘는다).
도구 설치와 지우기(`src/managers/tool_install_manager`, `src/core/infra`의 PATH, 프로세스, 잠금), 도구 상태 창과 도구 안내, 패키징을 바꿨을 때 돌린다.
생성이 아직 되는지만 볼 때(주기적인 점검, 생성기를 고쳤을 때)는 `-CreateOnly`로 돌린다 (10분쯤).

## 돌리기

```bash
npm run qa:sandbox
```

- `npm run qa:sandbox -- -NoMake`: make를 건너뛰고 `out\make`에 있는 Setup.exe를 쓴다.
- `npm run qa:sandbox -- -KeepOpen`: 끝나도 샌드박스를 닫지 않는다. 안을 직접 볼 때.
- `npm run qa:sandbox -- -CreateOnly`: 앱과 도구를 설치한 뒤 다섯 타입을 만드는 단계(01, 02, 10)만 돈다. 화면에서 지우기와 설치, 끊기, 동시에 하기, 모두 지우기는 건너뛴다.
- `-TimeoutMinutes <분>`: 기다리는 시간 (기본 60분).

필요한 것: Windows 10/11 Pro 이상에서 "Windows Sandbox" 기능을 켠 PC, 인터넷. 샌드박스는 한 번에 하나만 뜨므로 이미 떠 있으면 시작하지 않는다.
이 PC에는 아무것도 설치하지 않는다. 작업 폴더(`%TEMP%\pb-sandbox-qa\<시각>`)만 남고, 샌드박스 안의 것은 닫을 때 모두 사라진다.

## 결과

- 단계가 끝날 때마다 `01-clean-install  PASS 6  FAIL 0  (00:40)` 같은 줄이 나오고, 마지막에 `RESULT: PASS (50 checks)` 또는 `RESULT: FAIL`과 틀린 줄이 나온다.
- 끝 코드: 모두 통과하면 0, 틀리거나 돌지 않은 단계가 있으면 1, 시작하지 못했으면 2.
- 만들기 단계의 생성 경고(생성기가 끝내지 못한 일)는 틀림이 아니다. `10-create-projects.out.txt`에 타입마다 건수와 앞 세 줄이 남는다. 같은 경고가 되풀이되면 생성기를 손볼 때다.
- 자세한 것은 작업 폴더의 `results`: 단계마다 `<단계>.out.txt`, 명령의 JSON과 stderr, 화면 사진(`.png`), `summary.txt`.

## 단계

단계는 이름 순서로 돌고, 앞 단계가 남긴 상태(설치된 도구, 열어 둔 앱)를 이어서 쓴다.

| 단계 | 보는 것 |
| --- | --- |
| 01-clean-install | 깨끗한 시작(develop, PATH의 도구, `%APPDATA%\npm` 없음). Setup.exe `--silent` 설치. winapp 받기 |
| 02-cli-install-all | 명령으로 세 도구 설치. 탐색기에서 연 터미널이 새 PATH로 도구를 찾고 npx가 도는지. npm 전역 설치가 `%APPDATA%\npm`에 |
| 03-gui-in-use | node가 도는 중에 Node.js 지우기: 화면과 명령 모두 멈추고 아무것도 바꾸지 않는다. 화면에 프로그램 이름과 번호, 명령의 JSON에 까닭 |
| 04-gui-remove | 화면에서 Git 지우기: 창이 계속 응답하고, 폴더와 PATH 항목이 빠진다 |
| 05-gui-close-during-remove | 화면에서 Flutter SDK를 지우다가 창 닫기: 창은 바로 닫히고, 다 지운 뒤 앱이 스스로 끝난다 |
| 06-cli-kill-midway | 명령의 지우기와 받기를 중간에 강제 종료: 다음 `Tool.Status`가 남은 것을 치운다. 다시 설치해도 npm 전역 패키지가 남아 있다 |
| 07-concurrent | 명령이 설치하는 동안 다른 명령과 화면의 지우기는 "작업 중"으로 멈추고, 설치의 임시 폴더는 그대로, 설치는 성공한다 |
| 08-gui-install | 화면의 도구 안내에서 Git 설치: 창이 계속 응답하고 PATH에 등록된다 |
| 09-gui-close-during-install | 화면에서 설치하다가 창 닫기: 취소하고 정리한 뒤 앱이 스스로 끝난다 |
| 10-create-projects | 타입마다 프로젝트 하나를 명령으로 만든다 (Next.js + Supabase + Cloudflare, WXT + Supabase, Electron + Supabase, Flutter 데스크톱, Flutter 모바일). 먼저 필요한 도구를 갖춘다. 끝까지 만들어지면(종료 코드 0, `Ok`) PASS |
| 11-remove-all | 모두 지우기: develop이 비고 PATH에 develop 항목이 없다. `%APPDATA%\npm`과 그 PATH 항목은 남는다 |

## 파일

- `Start-SandboxQa.ps1`: 이 PC에서 돈다. make, 작업 폴더와 `.wsb` 만들기, 샌드박스 띄우기, 기다리기, 결과 세기, 닫기.
- `scripts/runner.ps1`: 샌드박스에 로그온하면 돈다. `steps`의 단계를 한 번씩 차례로 돌린다.
- `scripts/Common.ps1`: 단계들이 함께 쓰는 것 (경로, 화면의 글, 버튼 찾기, 상태 보기).
- `scripts/steps/NN-*.ps1`: 단계. 검사 한 줄은 `Check '<무엇>' (<조건>)`이고 `PASS:`, `FAIL:` 줄만 센다.

샌드박스 안에서 `scripts`는 `C:\pb\scripts`(읽기 전용), 결과는 `C:\pb\results`다.

## 고칠 때

- 스크립트는 ASCII로만 쓴다. 샌드박스의 Windows PowerShell 5.1은 BOM이 없는 파일을 시스템 코드 페이지로 읽는다.
  화면의 한국어 글은 `Common.ps1`에서 코드 포인트로 만든다. `src/core/localization/Strings.ts`의 그 글을 바꾸면 여기도 바꾼다 (옆에 Strings의 이름을 적어 두었다).
- 지운 뒤에 창이 다시 확인하는 동안에는 휴지통 버튼이 꺼져 있다. 버튼을 누르기 전에 `Wait-Idle`로 기다린다 (`Remove-Row`가 그렇게 한다).
- winapp(microsoft/winappCli)은 샌드박스 안에서만 받고 SHA-256을 맞춰 본다 (`01-clean-install`). 판을 바꾸면 주소와 해시를 함께 바꾼다. telemetry는 끈다.
- 새 단계는 번호를 붙여 `steps`에 더한다. 앞 단계의 상태를 이어 쓰므로, 순서를 바꾸거나 단계를 빼면 뒤 단계가 틀릴 수 있다.
- `out` 폴더를 샌드박스에 연결하지 않는다. 샌드박스가 잠가서 다음 make가 실패한다. 그래서 Setup.exe를 작업 폴더로 복사해 넘긴다.
