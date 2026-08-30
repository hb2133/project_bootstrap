# Supabase Add-on

현재 실험 프로필은 `nodejs-front`, `wxt-browser-extension`, `electron-desktop`이다.

현재 버전은 다음 항목을 제공한다.

- `src/core/addons/supabase/` 플랫폼별 기본 코드
- 환경 검증, Client 생성, 오류 변환, 최소 Auth Gateway와 DB 타입 자리
- `AgentWorks/docs/addons/supabase/`에 복사되는 공통 협업 절차와 플랫폼별 연동 매뉴얼
- 동적으로 생성되는 `AgentWorks/docs/addons/ADDON_INDEX.md` 등록 정보

프레임워크 초기화와 함께 실행할 때 필요한 npm 패키지를 설치한다. DB migration, 로그인 방식/UI와 도메인
Repository는 사용자와 실제 프로젝트 요구사항을 합의한 뒤 추가한다.
