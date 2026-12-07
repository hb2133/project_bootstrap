# WorkDocs 에이전트 진입 문서

이 문서는 에이전트가 `WorkDocs`에서 새 작업을 시작하거나 기존 작업을 찾을 때의 진입점이다.

먼저 `WORKDOCS_GUIDELINES.md`를 읽는다.
작업을 찾고 만드는 일은 아래 순서대로 파일을 읽고 복사하고 고쳐서 한다.

## 1. 기존 작업 찾기

현재 작업이 이미 존재할 수 있으면 먼저 찾는다.
각 작업의 정보는 작업 루트의 `Meta.md`에 있다: `cooperation/*/Meta.md`, `bugfix/*/Meta.md`.

- 전체 목록: 두 폴더의 `Meta.md`를 읽는다. `Title`, `Type`, `Tags`, `Origin`, `Status` 줄을 본다.
- 태그로 찾기: `Tags:` 뒤의 값을 쉼표로 나누고 앞뒤 공백을 뺀 태그 가운데 찾는 태그와 정확히 같은 것이 있는 작업을 고른다.
  예: `auth`를 찾을 때 `Tags: auth, session`은 맞고, `Tags: oauth`는 아니다.
- 관련 작업 찾기: 대상 작업의 `Tags:`에 있는 태그를 하나씩 위와 같이 찾는다. 태그를 하나라도 함께 쓰는 다른 작업이 관련 작업이다.

## 2. 새 작업 생성 전 확인

새 작업 루트를 만들기 전에 `tags/README.md`를 읽고 표준 태그를 확인한다.

`tags/README.md`에 표준 태그가 없으면 먼저 프로젝트 태그를 정의한다.
작업 루트의 `Meta.md`에서 사용할 태그는 반드시 이 파일에 정의된 표준 태그와
일치해야 한다.

## 3. 새 작업 생성

새 작업은 `templates/`를 복사해서 만든다. 아래 순서를 따른다.

1. 상위 분류를 고른다. 개선, 기능 작업, 조사, 협업성 작업은 `cooperation/`, 버그 수정은 `bugfix/`다.
2. `templates/work-root/`를 `<cooperation|bugfix>/<work-root-name>/`으로 복사한다. 그 경로에 폴더가 이미 있으면 복사하지 않는다.
3. `templates/todo/`를 2번에서 만든 작업 루트 안의 `TODO_01_<todo-name>/`으로 복사한다.
4. 복사한 파일에서 템플릿의 자리표시를 실제 값으로 바꾼다.
   - `Meta.md`: `Title`에 작업 제목, `Type`에 1번의 상위 분류(`cooperation` 또는 `bugfix`), `Tags`에 표준 태그를 쉼표와 공백(`, `)으로 구분해 적는다.
     `Status`는 `in_progress`로 둔다. 관련 원작업이 있으면 `Status` 줄 앞에 `Origin:` 줄을 더한다.
   - `README.md`: 첫 줄 `# Work Root`를 `# <작업 제목>`으로 바꾼다.
   - `TODO.md`, `TODO_01_*/review/README.md`: `TODO_01_첫번째_TODO_이름으로_교체`를 3번에서 만든 TODO 폴더 이름으로 바꾼다.
5. 확인한다.
   - `Meta.md`의 `Title`, `Type`, `Tags`, `Status`가 채워져 있고, `Type`이 작업 루트가 든 상위 폴더 이름과 같다.
   - `Tags`의 태그가 모두 `tags/README.md`에 `## ` 제목으로 정의된 표준 태그 이름과 정확히 같다. 코드 블록 안의 형식 예시는 태그가 아니다.
   - 템플릿의 자리표시(`작업 제목으로 교체`, `# Work Root`, `TODO_01_첫번째_TODO_이름으로_교체`)가 남아 있지 않다.

작업 루트 이름과 TODO 이름에는 경로 구분자(`/`, `\`)를 넣지 않는다.

예시: 버그 수정 작업 `BUG_5001_LoginSessionRefresh`를 만들고, 첫 TODO를 `ReproAndCause`, 태그를 `auth`, `session`으로 하면 아래 구조가 된다.

```text
bugfix/
  BUG_5001_LoginSessionRefresh/
    Meta.md
    README.md
    TODO.md
    TODO_01_ReproAndCause/
      Checklist.md
      Task.md
      review/
        README.md
```

`Meta.md`는 아래처럼 채운다.

```md
# Meta

Title: Login Session Refresh Fix
Type: bugfix
Tags: auth, session
Status: in_progress
```

## 4. TODO 추가

작업 루트에 다음 TODO를 더할 때도 `templates/todo/`를 복사한다.

1. 작업 루트의 `TODO.md` 목록(`Current Focus:` 위)과 작업 루트 안의 `TODO_*` 폴더에서 가장 큰 번호를 보고, 그다음 번호로 이름을 정한다. 번호는 두 자리로 쓴다 (`TODO_02_<todo-name>`, `TODO_03_<todo-name>` …).
2. `templates/todo/`를 그 이름으로 작업 루트 안에 복사한다. 그 경로에 폴더가 이미 있으면 복사하지 않는다.
3. 새 TODO의 `review/README.md`에서 `TODO_01_첫번째_TODO_이름으로_교체`를 새 TODO 폴더 이름으로 바꾼다.
4. 작업 루트의 `TODO.md`에서 `Current Focus:` 위 목록의 마지막 줄 다음에 `- [ ] <새 TODO 폴더 이름>` 줄을 더한다. 이 TODO를 바로 시작하면 `Current Focus`도 이 이름으로 바꾼다.
5. 확인한다: 새 TODO의 `review/README.md`에 `TODO_01_첫번째_TODO_이름으로_교체`가 남아 있지 않고, `TODO.md` 목록과 `TODO_*` 폴더가 1:1이다.

## 5. 생성 후 작성 순서

생성 직후 아래 파일을 실제 작업에 맞게 채운다.

1. `Meta.md`
2. `README.md`
3. `TODO.md`
4. `TODO_*/Task.md`
5. `TODO_*/Checklist.md`
6. `TODO_*/review/README.md`

작업 중에는 `Task.md`와 `Checklist.md`를 계속 최신화한다.
완료 가능 여부는 `Checklist.md`와 `review/README.md`로 판단한다.

## 6. 금지

- `templates/` 안의 원본 파일을 실제 작업 문서로 직접 수정하지 않는다.
- `tags/README.md`에 없는 태그를 사용하지 않는다.
- 역할 분할만을 위한 `handoff/`, `worker/`, `orchestrator/` 폴더를 만들지 않는다.
- 작업 문서를 WorkDocs 루트에 평면으로 만들지 않는다.
- 완료 판정은 `README.md`나 `Task.md`만 보고 하지 않는다.
