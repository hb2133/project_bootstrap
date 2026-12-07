# ConfirmLayeredPanel Definition

## Panel Type
- `LayeredPanel` (여러 BasePanel에서 쓸 수 있는 공용 확인 창)
- 구현 위치: `src/panels/layered/ConfirmLayeredPanel/`

## Purpose
- 되돌리기 어려운 작업 전에 내용을 보여주고 확인을 받는다. 답(확인, 취소)만 알리고 실행은 BasePanel이 맡는다.

## Sections
1. `ConfirmContentSection`: 제목, 대상 경로, 항목 목록
2. `ConfirmActionSection`: 취소, 확인

## Payload / Result
- Payload: `Title`, `Path`, `Rows`(Label · Value), `ConfirmLabel`, `CancelLabel`
- Result: 없음. 확인은 `OnComplete()`, 취소는 `OnRequestClose('cancel')`로 알린다.
- 닫힘 가능 여부는 stack entry의 `Dismissible`로 여는 쪽이 정한다.

## 현재 사용처
- `BootstrapBasePanel`: 기존 폴더에 추가할 때. 그대로 두는 것, 새로 넣는 것, 덮어쓰는 것을 보여준다.
