Project Bootstrap

새 프로젝트를 만드는 도구입니다.
이 폴더는 통째로 두고 씁니다. 실행 파일만 따로 옮기면 동작하지 않습니다.

화면으로 쓰기
  이 폴더의 project-bootstrap.exe 를 실행합니다.

터미널이나 에이전트로 쓰기
  이 폴더의 resources\bin\project-bootstrap.cmd 를 씁니다.
  명령은 call 뒤에 적습니다. 어떤 명령이 있고 무엇을 받는지는 다음 명령으로 봅니다.

    resources\bin\project-bootstrap.cmd call --list

  답은 표준 출력에 JSON 한 줄로 나옵니다 (Ok, 그리고 Result 또는 Error).
  오래 걸리는 명령의 진행 상황은 표준 오류로 한 줄씩 나옵니다.
  종료 코드는 성공 0, 실패 1, 쓰는 법이 틀리면 2입니다.

  터미널(cmd, PowerShell)은 project-bootstrap.exe 가 끝나기를 기다리지 않습니다.
  그래서 명령은 위의 .cmd 로 실행합니다. 끝날 때까지 기다리고 출력과 종료 코드를 그대로 넘깁니다.

새 프로젝트에 들어가는 문서와 설정
  resources\templates 에 있습니다. 도구가 만들 때마다 여기서 읽습니다.
  타입과 추가 기능의 목록은 실행 파일 안에 들어 있습니다.
