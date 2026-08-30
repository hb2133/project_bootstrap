# Tags

이 문서는 이 프로젝트의 WorkDocs 표준 태그 사전이다.

아직 실제 프로젝트 태그는 정의되지 않았다.

규칙:

- 태그는 작업 루트의 `Meta.md`에서만 사용한다.
- `Meta.md`의 `Tags` 값은 이 문서에 정의된 표준 태그 이름과 정확히 일치해야 한다.
- 이 파일에 작업 목록을 수동으로 적지 않는다.
- 작업 간 연결은 각 작업 루트의 `Meta.md`를 기준으로 조회한다.

새 태그는 아래 형식으로 추가한다.

```md
## tag_name
DisplayName: 표시 이름
Aliases: alias-a, alias-b
Description: 이 태그가 담당하는 작업 영역
```

## bootstrap
DisplayName: 프로젝트 부트스트랩
Aliases: generator, scaffold
Description: 프로젝트 생성기, 생성 설정, GUI 실행기와 기본 스캐폴드 작업

## addon
DisplayName: 선택형 애드온
Aliases: add-on, integration
Description: 프로젝트 타입별로 선택 설치하는 외부 연동 기반과 동적 문서 복사 작업
