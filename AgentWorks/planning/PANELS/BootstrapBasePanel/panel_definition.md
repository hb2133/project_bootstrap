# BootstrapBasePanel Definition

## Panel Type
- `BasePanel`
- 구현 위치: `src/panels/base/BootstrapBasePanel/`

## Purpose
- 새 프로젝트의 타입, 이름, 위치, 옵션을 정하고 생성 엔진을 실행한 뒤 결과를 확인한다.

## Views
같은 Panel 안에서 실행 상태에 따라 두 화면이 교체된다. 별도 BasePanel로 나누지 않는다.

### 설정 화면 (실행 전)
| Section | 역할 |
| --- | --- |
| `TypePickerSection` | 제목, 타입 타일 5개. 엔진을 찾지 못하면 경고 한 줄 |
| `ProjectFieldsSection` | 이름, 위치(+ 폴더 선택), 브라우저 확장일 때만 기본 화면 선택. 문제가 있을 때만 안내 한 줄 |
| `OptionsSection` | 프레임워크 초기화, Git 저장소 만들기, 타입에 맞는 추가 기능 |
| `ToolNoticeSection` | 필요한 도구가 없을 때만 화면 아래(버튼 줄 위)에 올라오는 안내. 설치, 설치 중 표시, 완료, 실패 |
| `ActionDockSection` | 실행 명령 보기, 미리 실행, 프로젝트 만들기 |

### 실행 화면 (실행 중 · 완료 · 실패 · 취소)
| Section | 역할 |
| --- | --- |
| `RunProgressSection` | 상태 제목, 생성 위치, 진행 단계 목록, 실패 안내 |
| `RunLogSection` | 엔진 출력 전체. 새 줄을 따라 자동으로 내려간다 |
| `ActionDockSection` | 진행률과 취소 / 폴더 열기와 새 프로젝트 / 다시 시도와 설정으로 돌아가기 |

## Primary State
- 엔진 catalog (타입, 애드온, 기본 위치)
- 타입, 이름, 위치, WXT 기본 화면, 프레임워크 초기화, Git, 기존 폴더 추가 여부, 선택한 애드온
- 같은 이름의 폴더 존재 여부
- 준비되지 않은 도구 목록, 도구 설치 상태 (Idle, Installing, Done, Failed), 마지막으로 보여준 안내와 열림 여부
- 실행 단계: Idle, Running, Succeeded, Failed, Cancelled / 미리 실행 여부
- 진행 단계 목록, 로그 줄
- 실행 명령 창 열림 여부, 알림 문구, layered stack

## Rules
- 이름 규칙은 `GenerationManager`의 검사와 같다. 실행 명령은 앱 실행 파일이 받는 형식(`project-bootstrap call Project.Create ...`)으로 조립한다.
  프레임워크 초기화와 Git은 기본으로 켜져 있어서, 껐을 때만 `--no-framework`, `--no-git`이 붙는다.
- 진행 단계는 `GenerationManager`가 보내는 단계 event(`RunStepEvent`)로 바꾼다. 로그 문구를 해석하지 않는다.
- 같은 이름의 폴더가 있으면 만들기를 막고, 그 자리에서 `기존 폴더에 추가`를 고를 수 있게 한다.
- 미리 실행은 파일을 만들지 않으므로 확인 창 없이 바로 실행한다.
- 실패 후 다시 시도할 때는 폴더가 남았는지 다시 확인한다.
- 필요한 도구가 없으면 `ToolNoticeSection`이 올라오고 `프로젝트 만들기`를 막는다. `미리 실행`은 막지 않는다.
  안내는 나타날 때와 사라질 때 높이와 투명도가 함께 움직인다. 사라지는 동안에도 마지막 내용이 보인다.
- Git을 켰는데 이 PC에 Git 사용자 정보가 없으면 같은 자리에 설정 안내가 나온다 (`설정 방법`, `다시 확인`). 앱이 대신 정하지 않는다.
- 같은 타입에서 설정만 바꿀 때는 새 확인 결과가 올 때까지 안내를 그대로 둔다. 닫혔다 다시 열리며 깜빡이지 않게 한다.
- 도구 안내의 위치는 시안(타입 타일 아래)과 다르다. 2026-10-04에 사용자가 화면 아래로 정했다.
  시안에 있던 설치 확인 창과 "설치" 진행 단계는 두지 않는다. 설치는 안내의 버튼으로만 한다.

## Layered Open Points
- `프로젝트 만들기` + 기존 폴더에 추가 → `ConfirmLayeredPanel` (바깥 클릭과 Esc로 닫히지 않는다)

## Keyboard
- `Ctrl+Enter`: 프로젝트 만들기
- `Esc`: 실행 명령 창 닫기
- `F12`: DevTools (개발 실행에서만)

## Tkinter 런처 기능 대응
| 기존 기능 | 위치 |
| --- | --- |
| 프로젝트 타입 선택 | `TypePickerSection` |
| 프로젝트 이름, 대상 경로, 찾아보기 | `ProjectFieldsSection` |
| WXT 기본 UI 엔트리 | `ProjectFieldsSection` (브라우저 확장에서만) |
| 프레임워크 초기화, Git | `OptionsSection` |
| 기존 프로젝트 루트 재사용 | `ProjectFieldsSection` 안내 줄의 `기존 폴더에 추가` |
| 호환 애드온 선택 | `OptionsSection` |
| 실행 명령 미리보기 | `ActionDockSection`의 `실행 명령` |
| 실행, 드라이런 | `ActionDockSection` |
| 실행 로그 | `RunLogSection` |
| 필수 도구 확인, 자동 설치 | `ToolNoticeSection` (버튼 없이 자동으로 확인, 없을 때만 나타남) |
| 타입 설명, 로그 지우기 | 없앰 (설명 문구를 두지 않고, 로그는 실행마다 새로 시작한다) |
