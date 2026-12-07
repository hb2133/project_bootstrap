# IMPLEMENTATION STEP WORKFLOW V1

## 1) 문서 역할
- 이 문서는 panel-section 구조를 실제 코드로 구현할 때 따르는 공용 step 문서다.
- 이 문서는 플랫폼별 파일 경로를 다시 길게 설명하지 않는다.
- 실제 경로와 파일 위치는 각 플랫폼의 architecture rules 문서를 따른다.
- 목적은 구현 순서를 통제해서, 화면 구조가 덜 닫힌 상태에서 controller나 manager를 먼저 만드는 일을 막는 것이다.

## 2) 기본 원칙
- 구현은 항상 작은 step으로 나눈다.
- 아직 닫히지 않은 책임을 앞 단계에서 억지로 구현하지 않는다.
- panel 구조, section 구조, interaction 구조, manager 추출은 한 번에 섞지 않는다.
- 플랫폼별 엔트리와 진입 연결은 가장 먼저 닫는다.

## 3) Step 개요
### Step 0. Platform Entry Bootstrap
- 프레임워크 초기화를 켜고 새 폴더에 만든 프로젝트에는 진입점과 shell 연결이 시작 코드에 들어 있다. 새로 만들지 않고, 들어 있는 연결이 도는지 확인한다. 들어 있지 않으면 architecture rules 문서의 App-Level 구조대로 먼저 잇는다.
- 현재 프로젝트가 어떤 `BasePanel`을 첫 화면으로 마운트할지 정한다.
- 이 단계는 platform-specific이지만, 원칙은 공통이다.

핵심 작업:
- 시작 코드의 진입 파일과 shell 연결 확인
- 첫 `BasePanel`의 이름과 끼울 자리 확인 (root 파일은 Step 1에서 만든다)
- 전역 design / config / localization 진입 확인

예시 메모:
- Flutter: `main.dart`가 `AppShell`을 올린다. 첫 `BasePanel`은 router(`app_router.dart`)가 고르는데, 시작 코드의 router는 빈 틀이라 Step 1에서 채운다.

이 Step에서 하지 않는 일:
- 세부 section 상호작용 구현
- manager 추출

완료 기준:
- 앱이 `AppShell`까지 뜬다.
- 첫 `BasePanel`을 끼울 자리가 정해져 있다.

### Step 1. Panel / Section Skeleton
- planning Step 1에서 만든 panel 폴더와 html 결과를 바탕으로 panel / section 뼈대를 만든다.
- 이 단계의 목적은 화면 구조를 실제 프로젝트 폴더와 UI root에 옮기는 것이다.

핵심 작업:
- `BasePanel` / `LayeredPanel` root 파일 생성
- `controller/`에 Controller의 최소 골격 생성 (로직은 Step 2에서 채운다)
- 첫 `BasePanel`을 Step 0에서 확인한 자리에 끼움
- `sections/` 뼈대 생성
- html 구조 반영
- section 순서와 배치 반영

이 Step에서 하지 않는 일:
- 복잡한 controller 로직 구현
- manager 분리
- 공용화

완료 기준:
- panel root가 보인다.
- 핵심 section이 모두 파일로 존재한다.
- html 구조가 대체로 반영된다.

### Step 2. Controller / Action / Interaction
- planning Step 2 결과를 바탕으로 panel 제어 흐름을 구현한다.
- 이 단계에서 controller, action, interaction, panel 전환, layered open/close를 연결한다.

핵심 작업:
- controller 구현
- 화면이 하는 일(동사)마다 action을 만들고 등록표에 모으기
- section 이벤트를 UIStateEdit의 setter나 묶인 action에 연결
- panel 전환 처리
- layered panel open / close / completion 처리
- 이 단계의 동작에 꼭 필요한 manager 만들기. 기준 데이터를 읽는 데이터 manager, action이 외부 연동을 쓸 때 거치는 외부 연동형 manager처럼, architecture rules 문서의 manager 유형에 해당하고 manager가 아니면 둘 곳이 없는 책임이 그렇다.
- 주인이 하나로 정해지지 않는 자료형은 처음부터 `define`에 둔다.

이 Step에서 하지 않는 일:
- 여러 panel에 겹친 책임을 한곳으로 모으기 (Step 3에서 한다)
- 구조가 안 닫힌 section을 다시 뜯기

완료 기준:
- 주요 CTA가 동작한다.
- panel 전환과 layered 흐름이 연결된다.
- controller 책임 범위가 드러난다.

### Step 3. Manager Extraction
- planning Step 3 결과를 바탕으로 architecture rules 문서의 manager 유형에 해당하는 책임만 manager로 올린다.
- 이 단계는 구현 마무리 단계이지, 시작 단계가 아니다.

핵심 작업:
- 여러 panel에 겹친 책임과 유형 확인
- manager 생성
- action에서 manager 호출로 정리
- 한 panel이나 manager의 Types에 남아 있는, 주인이 하나로 정해지지 않는 자료형을 `define`으로 옮김

이 Step에서 하지 않는 일:
- panel 문맥에 강하게 묶인 로직까지 억지로 공용화
- 어느 유형에도 해당하지 않는 책임의 조기 추상화

완료 기준:
- architecture rules 문서의 manager 유형에 해당하는 책임만 manager가 된다.
- panel과 manager 책임이 분리된다.

## 4) 플랫폼 문서와의 관계
- 이 문서는 `무슨 순서로 구현할지`를 설명한다.
- 각 플랫폼 architecture 문서는 `어디에 구현할지`를 설명한다.
- 따라서 구현자는 항상:
1. 이 문서로 현재 step을 확인하고
2. 해당 플랫폼 architecture 문서로 실제 경로를 확인한다.

## 5) 구현 순서 원칙
- Step 0이 닫히기 전에는 Step 1을 깊게 진행하지 않는다.
- Step 1이 닫히기 전에는 Step 2를 깊게 진행하지 않는다.
- Step 2가 닫히기 전에는 Step 3를 시작하지 않는다.
- 예외가 필요하면 그 이유를 문서에 남긴다.
- 어느 Step에서든 manager나 `core`에 넣은 것이 있으면 그 작업을 마칠 때 사용자에게 보고한다.

## 6) 리뷰 연결 원칙
- 리뷰도 현재 구현 step에 맞춰 집중한다.
- Step 1 구현 리뷰는 화면 구조와 section 반영에 집중한다.
- Step 2 구현 리뷰는 controller, action, interaction 흐름에 집중한다.
- Step 3 구현 리뷰는 manager 책임과 공용화 범위에 집중한다.
