# Bootstrap Add-on Scaffold

## Summary
- 프로젝트 타입에 따라 선택 가능한 애드온을 생성 결과에 합성하는 최소 기반을 만든다.

## Background
- Supabase 연동 경험을 다음 프로젝트에서 재사용하되, 프로젝트별 DB와 실제 API 코드는 사전 생성하지 않는다.
- Node.js, WXT, Electron은 각각 독립된 초기 템플릿을 갖고 동일한 애드온 선택 흐름을 사용한다.

## Scope
- CLI의 선택형 애드온 인자와 호환성 검증
- GUI의 플랫폼별 동적 애드온 체크박스
- 세 플랫폼용 `src/core/addons/supabase/` 기본 코드
- 환경·Client·오류·최소 Auth Gateway·DB 타입 자리
- 선택 시 복사되는 공통 협업 절차와 플랫폼별 Supabase 매뉴얼
- 프레임워크 초기화 시 플랫폼별 npm 의존성 설치
- 실제 migration, 로그인 방식/UI, 도메인 Repository와 원격 프로젝트 생성은 제외

## References
- `config/bootstrap_config.json`
- `scripts/bootstrap.py`
- `tkinter_launcher/bootstrap_launcher.py`
- `AgentWorks/docs/project-rules/architecture/`

## Current Status
- TODO 01의 최소 애드온 생성 기반은 구현 및 자동 검증 완료
- 다음 재개 지점은 TODO 02의 GUI 실사용 테스트와 구조 확정

## Resume Point
- Windows GUI에서 Node.js, WXT, Electron을 직접 선택해 체크박스 표시와 생성 결과를 사람이 확인한다.
- 현재 provider 기반 코드를 기준으로 애드온 manifest, 기존 프로젝트 충돌 정책, 설치 기록 방식을 결정한다.
- 실제 프로젝트를 대상으로 migration/RLS, 인증 방식, 도메인 Repository를 협의하고 연결하는 절차를 검증한다.
