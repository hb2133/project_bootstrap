# Task

## Context
- 이 PC에서 WindowsApps가 PATH에 없지만 WinGet은 전체 경로로 정상 실행된다.

## Fix Notes
- core/infra/WindowsUserPath.ts에 WindowsApps와 GitHub CLI 기본 설치 경로를 추가했다. 앱 내부 PATH만 보강한다.
- 기존 Integration 유형 ToolInstallManager가 WinGet 버전 명령의 성공과 설치 불가 사유를 판단한다. 새 Manager는 만들지 않았다.
- ToolReadinessManager가 사유를 전달하고 Panel Controller가 안내 상세에 표시한다.

## Observed Issues
- 기존 bootstrap_task 테스트 하나가 gh 설치를 가정했다. 기존 stub 도우미를 적용해 PC 환경 의존성을 제거했다.

## Result
- 타입 검사, 린트, git diff --check 통과.
- 전체 엔진 테스트 252개 통과, 9개 건너뜀, 실패 0.
- 개발 앱의 Screen.Read에서 GitHub CLI 설치 안내와 활성화된 InstallTools 버튼 확인.
- out/updated에 Windows 패키징 완료. 새 패키지 Tool.Check가 GitHub CLI 미준비 및 Tool.Install 명령을 정상 반환한다.
- 사용자가 설치 버튼 동작을 확인했다.
- 실제 설치와 시각 스크린샷 검사는 수행하지 않았다.
