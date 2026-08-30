# Tkinter 부트스트랩 실행기

`project_bootstrap`의 얇은 GUI 실행기다.

목적:
- 사람이 CLI 인자를 직접 치지 않고도 bootstrap을 실행할 수 있게 한다.
- 실제 bootstrap 로직은 바깥의 `../scripts/bootstrap.py`를 그대로 재사용한다.

특징:
- Python 표준 라이브러리인 `tkinter`만 사용한다.
- 프로젝트 타입, 이름, 경로, 옵션을 입력받는다.
- 프로젝트 타입을 선택하면 호환되는 애드온을 복수 선택 가능한 체크박스로 표시한다.
- 선택한 프로젝트 타입에 따라 초기화 명령과 후처리 내용을 설명 패널로 보여준다.
- 실행 로그를 창 안에서 바로 확인할 수 있다.
- 실행될 명령을 미리 보여준다.

실행:

```bash
python bootstrap_launcher.py
```

Windows CMD:

```cmd
python H:\Web_App_Proj\0.GlobalDocs\project_bootstrap\tkinter_launcher\bootstrap_launcher.py
```

현재 지원 타입:
- `nodejs-front`
- `wxt-browser-extension`
- `electron-desktop`
- `flutter-desktop`
- `flutter-mobile`

주의:
- 프로젝트 타입을 선택하기 전에는 애드온 목록이 비어 있다.
- 현재 Supabase 애드온은 Node.js, WXT, Electron에서만 표시된다.
- 실제 bootstrap은 외부 명령(`npx`, `flutter`, `git`)을 호출하므로, 해당 도구가 PATH에 있어야 한다.
- `bootstrap.py`와 같은 Python 인터프리터로 실행된다.
