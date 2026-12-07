# Tags

이 문서는 이 프로젝트의 WorkDocs 표준 태그 사전이다.

규칙:

- 태그는 작업 루트의 `Meta.md`에서만 사용한다.
- `Meta.md`의 `Tags` 값은 이 문서에 정의된 표준 태그 이름과 정확히 일치해야 한다.
- 이 파일에 작업 목록을 수동으로 적지 않는다.
- 작업 간 연결은 각 작업 루트의 `Meta.md`를 기준으로 조회한다.

새 태그는 아래 형식으로 이 문서 끝에 추가한다. 코드 블록 밖의 `## ` 제목이 태그 이름이다.

```md
## tag_name
DisplayName: 표시 이름
Aliases: alias-a, alias-b
Description: 이 태그가 담당하는 작업 영역
```

## workbench-ui
DisplayName: 워크벤치 화면
Aliases: ui, design, panel
Description: 프로젝트 생성 화면의 panel / section 기획, 디자인 시안, frontend 구현 작업

## engine
DisplayName: 생성 엔진
Aliases: bootstrap, generator, template
Description: 프로젝트를 만드는 매니저(src/managers), CLI, 설정, 애드온, 템플릿 원본과 그 테스트
