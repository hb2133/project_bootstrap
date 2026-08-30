# Task

## Context
- C4 공식 문서 형식에 맞춰 Project Bootstrap을 Context와 Container 단계까지 시각화한다.

## Current Understanding
- Context는 개발자·AI 코딩 에이전트·외부 도구와 생성 대상의 관계를 보여준다.
- Container는 Tkinter 실행기, Bootstrap CLI, 필수 도구 점검기와 템플릿·설정 카탈로그의 책임을 보여준다.

## Observed Issues
- C4 표기법은 특정 도형을 강제하지 않으므로 제목, 타입, 설명, 기술, 관계 라벨과 범례가 스스로 이해되도록 구성해야 한다.

## Decision Notes
- GitHub와 포트폴리오에서 바로 표시할 PNG와 편집 가능한 SVG 원본을 함께 제공한다.
- Component와 Code 단계는 사용자 요청 범위에서 제외한다.

## Implementation Notes
- 1600×1000 System Context 및 Container 다이어그램을 SVG로 작성하고 PNG로 렌더링했다.
- 프로젝트명·컨테이너명·기술 스택·C4 타입은 영어로 유지하고 책임 설명, 관계 라벨과 범례는 한글로 현지화했다.
- `docs/architecture/README.md`에 범위, 요소, 관계, 표기 원칙과 C4 공식 출처를 기록했다.
- 루트 README에 두 다이어그램과 원본·해설 링크를 추가했다.

## Result
- SVG XML 파싱, 1600×1000 PNG 렌더링과 한글 가독성 확인, Python 컴파일과 프로젝트 생성 드라이런이 통과했다.

## History Index
- `review/R01_2026-08-30_AI.md`
