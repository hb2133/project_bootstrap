# Checklist

## Manual Validation
- [ ] Windows GUI에서 플랫폼 미선택 상태를 확인한다.
- [ ] Node.js, WXT, Electron별 Supabase 옵션 표시를 확인한다.
- [ ] Flutter 전환 시 비호환 선택 해제를 확인한다.
- [ ] GUI 드라이런의 `--addon supabase` 전달을 확인한다.
- [ ] GUI로 생성한 프로젝트의 폴더와 매뉴얼을 직접 확인한다.
- [ ] 애드온 미선택 생성 결과와 비교한다.

## Structure Decisions
- [x] `src/core/addons/` 경로 이름을 확정한다.
- [ ] 중앙 설정과 애드온별 manifest의 역할을 결정한다.
- [ ] 기존 프로젝트 파일 충돌 정책을 결정한다.
- [ ] 생성 프로젝트의 설치 애드온 기록 방식을 결정한다.
- [x] `docs/addons/ADDON_INDEX.md` 기반 동적 매뉴얼 색인 방식을 결정한다.
- [x] 생성된 docs index 구조도에 실제 `addons/`와 플랫폼 규칙 폴더만 표시한다.
- [x] 동적 `ADDON_INDEX.md`에 별도 문서 없이 공통 Manager·Repository 경계를 안내한다.
- [x] 기본 아키텍처 문서를 수정하지 않고 docs index에는 애드온 탐색 링크만 추가하도록 분리한다.
- [x] 실제 Supabase 초기 코드 범위를 provider 기반으로 정의한다.

## Supabase Foundation
- [x] Node.js/Next.js 환경·Browser/Server Client·오류·Auth Gateway·DB 타입 골격을 추가한다.
- [x] WXT 환경·Extension Client·extension storage·오류·Auth Gateway·DB 타입 골격을 추가한다.
- [x] Electron 환경 주입·Renderer Client·오류·Auth Gateway·DB 타입 골격을 추가한다.
- [x] 프레임워크 초기화 시 플랫폼별 npm 의존성 설치를 연결한다.
- [x] 공통 API 연동 및 사용자 협업 절차 매뉴얼을 추가한다.
- [x] 플랫폼별 후속 연동 매뉴얼을 실제 코드 구조에 맞춰 갱신한다.
- [x] 세 플랫폼 생성 코드의 타입 검사와 문서 색인을 검증한다.

## Review Follow-ups
- [ ] 사용자 테스트와 구조 결정 후 기록한다.
