# PREREQUISITES USAGE V1

## 1) 문서 역할
- 이 문서는 bootstrap 실행 전에 필요한 도구를 점검하는 보조 스크립트 사용법을 설명한다.
- 목적은 `bootstrap.py` 실행 전에 필수 명령이 준비되어 있는지 빠르게 확인하는 것이다.

## 2) 대상 스크립트
- `scripts/install_prerequisites.py`

## 3) 기본 명령
```bash
python3 scripts/install_prerequisites.py <project_type>
```

Windows CMD:
```cmd
python H:\Web_App_Proj\0.GlobalDocs\project_bootstrap\scripts\install_prerequisites.py <project_type>
```

## 4) 지원 타입
- `nodejs-front`
- `wxt-browser-extension`
- `electron-desktop`
- `flutter-desktop`
- `flutter-mobile`

## 5) 하는 일
- 현재 OS 기준으로 필요한 명령이 PATH에 있는지 확인한다.
- 부족한 명령이 있으면 `MISSING`으로 표시한다.
- 타입별 추가 메모를 함께 출력한다.

## 6) Linux apt 설치 옵션
리눅스에서는 일부 타입에 대해 apt 패키지 설치를 시도할 수 있다.

```bash
python3 scripts/install_prerequisites.py flutter-desktop --install-linux-apt
```

현재 apt 설치 목록이 정의된 타입:
- `flutter-desktop`

포함 패키지:
- `clang`
- `cmake`
- `ninja-build`
- `pkg-config`
- `libgtk-3-dev`

## 7) 예시
```bash
python3 scripts/install_prerequisites.py nodejs-front
python3 scripts/install_prerequisites.py wxt-browser-extension
python3 scripts/install_prerequisites.py electron-desktop
python3 scripts/install_prerequisites.py flutter-desktop
python3 scripts/install_prerequisites.py flutter-mobile
```

## 8) 주의사항
- 이 스크립트는 bootstrap 본체를 대체하지 않는다.
- `--install-linux-apt`는 Linux에서만 동작한다.
- Windows의 Visual Studio, Android Studio, Xcode 같은 대형 도구는 자동 설치하지 않는다.
- 즉 현재 버전은 `체크 + 일부 리눅스 패키지 설치`까지만 담당한다.
