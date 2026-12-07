# Windows 도구 탐색과 자동 설치 판정 보강

WindowsApps가 PATH에 없어 GitHub CLI 설치 버튼이 표시되지 않는 문제를 수정했다.

범위: 앱 내부 도구 탐색, 설치 가능 여부와 사유, 회귀 테스트, Windows 패키징.
사용자 PATH와 실제 도구 설치는 변경하지 않았다.
패키지: `out/updated/project-bootstrap-win32-x64/` (Git 제외).
