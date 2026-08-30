# Task

## Context
- 기존 부트스트랩은 프로젝트 타입별 스캐폴드와 문서만 복사하며 선택형 애드온 개념이 없다.
- 첫 실험 대상으로 Node.js, WXT, Electron용 Supabase 빈 골격과 샘플 매뉴얼을 제공한다.

## Current Understanding
- 플랫폼은 단일 선택이고 애드온은 복수 선택이므로 GUI는 동적 체크박스 목록이 적합하다.
- CLI가 최종 호환성 검증과 복사를 소유하고 GUI는 `--addon` 인자만 구성한다.
- 애드온 템플릿은 플랫폼별로 독립 보관한다.

## Observed Issues
- WSL Python에는 `tkinter` 모듈이 없어 GUI import 검증이 불가능했다.
- 동일 Windows 환경의 Python 3.13으로 GUI를 생성하고 동적 선택 동작을 별도 검증했다.

## Decision Notes
- 이번 TODO에서는 실제 Supabase 코드를 생성하지 않는다.
- 빈 디렉터리는 생성 결과와 Git에서 유지되도록 `.gitkeep`을 사용한다.

## Implementation Notes
- `bootstrap_config.json`에 애드온별 플랫폼 프로필, 표시 이름, 템플릿과 문서 복사 규칙을 추가했다.
- CLI에 반복 가능한 `--addon`과 중복 정리·호환성 검증·스캐폴드/문서 복사를 추가했다.
- GUI는 프로젝트 타입 미선택 상태로 시작하고 타입별 호환 애드온 체크박스를 동적으로 구성한다.
- Supabase는 Node.js, WXT, Electron별 독립 빈 폴더 템플릿과 샘플 매뉴얼을 가진다.
- 애드온 시스템의 고정 구조는 `AgentWorks/docs/architecture/ADDON_TEMPLATE_ARCHITECTURE_V1.md`에 기록했다.

## Result
- 세 지원 타입 모두 `src/core/addons/supabase/{auth,generated}`와 해당 플랫폼 매뉴얼 복사에 성공했다.
- 애드온 미선택 프로젝트에는 관련 폴더와 문서가 생성되지 않았다.
- Flutter에서 Supabase를 강제 지정하면 생성 전에 호환성 오류로 중단된다.
- JSON, Python 문법, Windows GUI 동적 선택 검증을 통과했다.

## History Index
- 아직 분리된 이력이 없다.
