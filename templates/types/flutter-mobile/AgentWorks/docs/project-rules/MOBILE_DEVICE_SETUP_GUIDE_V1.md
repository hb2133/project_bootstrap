# 모바일 기기 실행 환경 안내서 (Android) V1

## 1) 문서 역할
- 이 문서는 Flutter 모바일 앱을 Android 에뮬레이터나 실제 폰에서 실행할 수 있게 PC를 준비하는 순서와, 준비됐는지 확인하는 방법을 정리한다.
- 언제 확인하고 무엇을 지켜야 하는지는 `FLUTTER_PLATFORM_PROFILE_MOBILE_V2.md`의 `기기 실행 환경`이 정한다. 이 문서는 그 절이 가리키는 구체적인 순서다.
- Android Studio 없이 명령줄 도구만으로 준비하는 길을 적는다. Android Studio가 이미 있으면 3절의 확인만 하면 된다.
- Windows 기준으로 적었다. macOS와 Linux는 쓰는 도구는 같고 경로와 설치 명령이 다르다.
- 도구의 이름과 옵션은 바뀔 수 있다. 여기 적힌 것과 다르면 `flutter doctor -v`의 안내와 공식 문서를 따른다.
  - Flutter: https://flutter.dev/to/windows-android-setup
  - Android 명령줄 도구: https://developer.android.com/studio#command-line-tools-only

## 2) 먼저 지킬 것
- 사용자의 동의 없이 아무것도 설치하지 않는다. 설치하기 전에 무엇을 어디서 받는지, 대략 얼마나 큰지, 어디에 놓이는지를 알린다.
- Android SDK의 약관과 라이선스에 동의하는 것은 사용자다. 무엇에 동의하는 것인지 알리고 동의하는지 묻는다.
  동의한다는 답을 받은 뒤에는 에이전트가 받기와 동의 명령을 실행해도 된다. 답 없이 동의하지 않는다 (5-2절, 5-3절).
- Windows 기능이나 펌웨어 설정처럼 시스템 설정을 바꾸는 일은 사용자가 직접 한다. 에이전트는 무엇을 켜야 하는지만 알린다.
- 버전 번호를 외워서 쓰지 않는다. 그때 받을 수 있는 것을 명령으로 확인해서 고른다.
- 준비가 끝나지 않았으면 기기에서 확인했다고 보고하지 않는다. 확인한 범위와 못 한 범위를 나누어 알린다.

## 3) 지금 상태 확인
프로젝트 폴더에서 실행한다.

```bash
flutter doctor -v
flutter devices
flutter emulators
java -version
```

- `Android toolchain` 줄이 `[√]`이면 Android SDK는 준비된 것이다. 6절이나 7절로 간다.
- `Unable to locate Android SDK`가 나오면 SDK가 없는 것이다. 4절부터 진행한다.
- `cmdline-tools component is missing`, `Android license status unknown`은 SDK는 있는데 일부가 빠진 것이다. 5-2절, 5-3절을 본다.
- `java`를 찾지 못하면 5-1절이 필요하다.
- `Android Studio (not installed)`는 문제가 아니다. 명령줄 도구만으로 실행할 수 있다.
- `flutter devices`나 `flutter emulators`에 이미 쓸 수 있는 것이 있으면 새로 준비하지 않는다. 묻지 않고 그것으로 진행한다. 에뮬레이터는 6-3절대로 띄우기만 한다.

## 4) 무엇으로 실행할지 정하기
새로 준비해야 할 때만 사용자에게 묻고 정한다. 추측해서 고르지 않는다.
이미 준비된 에뮬레이터나 폰이 있으면 묻지 않고 그것을 쓴다 (3절). 준비된 것이 둘 이상이고 어느 것으로 할지 분명하지 않을 때만 묻는다.

| | 에뮬레이터 | 실제 폰 |
|---|---|---|
| 추가로 받는 것 | 에뮬레이터와 기기 이미지 (가장 크다) | 없음 |
| 사용자가 할 일 | 가상화가 꺼져 있으면 켜기 | 폰에서 USB 디버깅 켜고 연결 허용 |
| 좋은 점 | 폰 없이 언제든 실행하고 확인할 수 있다 | 실제 기기 그대로다 |
| 한계 | 카메라, 센서, 성능이 실제와 다르다 | 폰이 연결된 동안만 쓸 수 있다 |

- 둘 다 5절의 설치가 필요하다. 에뮬레이터는 6절, 실제 폰은 7절을 이어서 한다.

## 5) 설치 (명령줄 도구)
아래 순서로 한다. 단계마다 2절대로 먼저 알리고 동의를 받는다.

### 5-1) Java (JDK)
- Android 빌드에 필요하다. 이미 있으면 건너뛴다.
- 받을 수 있는 것을 찾아서 장기 지원(LTS) 버전을 설치한다.

```bash
winget search OpenJDK
winget install --id <고른 패키지 ID>
```

- 설치한 뒤 새 터미널에서 `java -version`으로 확인한다. 설치 전에 열어 둔 터미널에는 보이지 않을 수 있다.
- Flutter가 다른 Java를 쓰고 있으면 위치를 알려 준다: `flutter config --jdk-dir "<JDK 폴더>"`
- 이 프로젝트의 빌드 설정과 맞는 Java인지는 5-5절의 명령으로 본다.

### 5-2) Android SDK 명령줄 도구
- 공식 페이지의 "Command line tools only"에서 Windows용 zip을 받는다 (1절의 주소).
  받을 때 약관 동의 창이 뜬다. 약관에 동의하는 일이므로, 사용자에게 그 페이지의 약관에 동의하는지 먼저 묻는다.
  동의한다는 답을 받으면 에이전트가 페이지에 적힌 주소에서 받아도 된다. 사용자가 직접 받겠다고 하면 받은 파일의 위치를 묻는다.
  답을 받기 전에 주소로 바로 받아서 동의 창을 건너뛰지 않는다.
- SDK 폴더를 정한다. 따로 정할 이유가 없으면 `C:\Android\Sdk`처럼 사용자 폴더의 `AppData` 밖에 있는 단순한 경로를 쓴다.
  에이전트를 실행하는 앱에 따라서는 `AppData` 아래에 쓴 파일이 그 앱의 전용 폴더에 놓인다. 그러면 사용자의 다른 터미널이나 편집기에서는 그 폴더가 보이지 않는다.
  경로에 공백이나 한글이 들어가도 빌드 도구가 실패할 수 있다.
- zip을 풀면 `cmdline-tools` 폴더가 나온다. 그 안의 내용이 아래 자리에 오도록 놓는다. 폴더 이름 `latest`가 꼭 있어야 한다.
  Windows의 기본 압축 풀기(`Expand-Archive`)는 경로가 길면 실패할 수 있다. 그때는 `tar -xf <zip 파일>`로 푼다.

```text
<SDK 폴더>\cmdline-tools\latest\bin\sdkmanager.bat
<SDK 폴더>\cmdline-tools\latest\lib\...
```

- `sdkmanager`는 Java를 찾아야 실행된다. 방금 설치해서 터미널이 Java를 못 찾으면 그 실행에만 `JAVA_HOME`을 JDK 폴더로 지정한다.

### 5-3) 라이선스 동의 (사용자에게 묻고 진행)
- 구성품을 받기 전에 먼저 한다. 동의하지 않은 상태에서는 `sdkmanager`가 구성품을 받지 않는다.
- 아래 명령은 라이선스마다 동의할지 묻는다. 먼저 사용자에게 Android SDK 라이선스에 동의하는지 묻는다.
  동의한다는 답을 받으면 에이전트가 명령을 실행하고 질문마다 `y`로 답한다. 답 없이 실행하지 않는다.
  사용자가 직접 하겠다고 하면 그대로 붙여 넣을 수 있게 경로를 채운 한 줄로 준다. 이때 경로는 사용자의 터미널에서도 보이는 위치여야 한다 (5-2절).

```bash
"<SDK 폴더>\cmdline-tools\latest\bin\sdkmanager.bat" --licenses
```

- 이 단계에서는 `flutter doctor --android-licenses`를 쓸 수 없다. 명령줄 도구만 있는 상태에서는 Flutter가 아직 SDK를 찾지 못한다.
  SDK가 이미 인식되는 상태(`flutter doctor`가 SDK는 찾았는데 라이선스만 모른다고 할 때)에서는 `flutter doctor --android-licenses`를 써도 된다.

### 5-4) 구성품 받기
- 받을 수 있는 것을 먼저 본다.

```bash
"<SDK 폴더>\cmdline-tools\latest\bin\sdkmanager.bat" --list
```

- 기본으로 필요한 것은 셋이다. 번호는 목록에서 안정 버전 가운데 가장 높은 것을 고른다.

```bash
"<SDK 폴더>\cmdline-tools\latest\bin\sdkmanager.bat" "platform-tools" "platforms;android-<번호>" "build-tools;<번호>"
```

- `flutter doctor -v`가 특정 번호를 요구하면 그 번호를 받는다.
- 빌드 중에 더 필요한 구성품(다른 platform, NDK 등)은 라이선스에 동의돼 있으면 빌드 도구가 알아서 받는다.

### 5-5) Flutter에 알려 주기
```bash
flutter config --android-sdk "<SDK 폴더>"
flutter doctor -v
flutter analyze --suggestions
```

- `flutter doctor -v`에서 `Android toolchain`이 `[√]`인지 확인한다.
- `flutter config`의 설정은 사용자 폴더의 `AppData`에 저장된다. 5-2절과 같은 이유로 사용자의 다른 터미널에서는 이 설정이 보이지 않을 수 있다.
  사용자가 자기 터미널에서도 Flutter를 쓴다면, 같은 `flutter config` 명령(`--android-sdk`, `--jdk-dir`)을 그쪽에서 한 번 실행해 달라고 알린다.
- `flutter analyze --suggestions`는 이 프로젝트의 Java, Gradle, Android 빌드 플러그인 버전이 서로 맞는지 알려 준다. 맞지 않는다고 나오면 Java를 안내된 범위의 버전으로 바꾼다.

## 6) 에뮬레이터
### 6-1) 가상화 확인
- 에뮬레이터를 받은 뒤 가속을 쓸 수 있는지 본다.

```bash
"<SDK 폴더>\emulator\emulator.exe" -accel-check
```

- 쓸 수 없다고 나오면 사용자에게 알린다. 보통 Windows 기능의 "Windows 하이퍼바이저 플랫폼"을 켜고 재부팅하면 된다. 펌웨어에서 가상화가 꺼져 있을 수도 있다. 둘 다 사용자가 직접 한다.

### 6-2) 받기와 만들기
- 에뮬레이터와 기기 이미지를 받는다. 이미지의 이름은 외워서 쓰지 않고 목록(`sdkmanager --list`)에서 찾는다.
  5-4절에서 고른 platform과 같은 번호의 `x86_64`용 가운데, 종류가 `google_apis`로 시작하는 것을 고른다. 번호에 따라 뒤에 다른 말이 붙은 이름만 있을 수 있다.
  그 번호에 맞는 이미지가 없으면 이미지가 있는 가장 높은 번호를 고르고 그 번호의 platform도 받는다.

```bash
"<SDK 폴더>\cmdline-tools\latest\bin\sdkmanager.bat" "emulator" "system-images;android-<번호>;<이미지 종류>;x86_64"
"<SDK 폴더>\cmdline-tools\latest\bin\avdmanager.bat" list device
"<SDK 폴더>\cmdline-tools\latest\bin\avdmanager.bat" create avd -n <에뮬레이터 이름> -k "system-images;android-<번호>;<이미지 종류>;x86_64" -d <기기 프로필 ID>
flutter emulators
```

- 가상 기기는 `avdmanager`로 만든다. `flutter emulators --create`는 받은 이미지를 찾지 못할 때가 있다.
- 기기 프로필은 `list device`의 목록에서 폰 하나를 고른다. `-d`를 주지 않으면 명령이 되묻느라 멈춘다.
- 만든 뒤 `flutter emulators`에 보이면 된다.

### 6-3) 띄우기
```bash
flutter emulators --launch <에뮬레이터 ID>
flutter devices
```

- 처음 켤 때는 몇 분 걸린다. `flutter devices`에 `emulator-...`가 보일 때까지 기다린다.
- 부팅이 끝났는지는 `"<SDK 폴더>\platform-tools\adb.exe" shell getprop sys.boot_completed`가 `1`을 돌려주는지로 본다.

## 7) 실제 폰
- 사용자가 폰에서 한다: 설정에서 개발자 옵션을 켜고 "USB 디버깅"을 켠다. USB로 연결하면 폰에 뜨는 "USB 디버깅을 허용하시겠습니까"를 허용한다.
- `flutter devices`에 폰이 보이면 된다. `unauthorized`로 나오면 폰에서 허용을 누르지 않은 것이다.
- 보이지 않으면 케이블이 충전 전용인지, 폰 제조사의 USB 드라이버가 필요한지 확인한다.

## 8) 준비됐는지 확인
아래가 모두 되면 준비가 끝난 것이다.

```bash
flutter doctor -v
flutter devices
flutter run -d <기기 ID>
flutter build apk --debug
```

- `Android toolchain`이 `[√]`이다.
- `flutter devices`에 에뮬레이터나 폰이 있다.
- `flutter run`으로 앱이 기기에 뜬다. 첫 빌드는 필요한 것을 받느라 10분 넘게 걸릴 수 있다. 멈춘 것으로 보고 끊지 않는다.
- `flutter build apk --debug`가 끝나고 APK의 위치가 출력된다.

## 9) 앱을 띄운 뒤 확인하는 방법
- 화면 캡처: `flutter screenshot -d <기기 ID> -o <파일 이름>.png`
- 화면을 누르기: `"<SDK 폴더>\platform-tools\adb.exe" shell input tap <x> <y>`
- 글자 입력: `"<SDK 폴더>\platform-tools\adb.exe" shell input text "<글자>"`
- 로그: `flutter run`의 출력, 또는 `flutter logs -d <기기 ID>`
- 화면 크기별 확인(`FLUTTER_PLATFORM_PROFILE_MOBILE_V2.md`의 크기 클래스)은 에뮬레이터를 그 크기로 만들거나 위젯 테스트에서 화면 크기를 지정해서 한다.
  에뮬레이터를 새로 만들지 않고 화면 크기만 잠시 바꿀 수도 있다: `adb.exe shell wm size <가로>x<세로>`, `adb.exe shell wm density <값>`.
  확인이 끝나면 `wm size reset`, `wm density reset`으로 되돌린다.

## 10) 자주 막히는 곳
- `sdkmanager`가 SDK 위치를 모른다고 한다: `cmdline-tools\latest\` 구조가 아니다 (5-2절).
- 빌드가 Java 버전 오류로 실패한다: `flutter analyze --suggestions`가 알려 주는 범위의 Java로 바꾸고 `flutter config --jdk-dir`로 알려 준다.
- `Android license status unknown` 또는 빌드 중 라이선스 오류: 5-3절을 아직 하지 않았다.
- `sdkmanager`가 구성품을 받지 않고 라이선스를 묻다가 끝난다: 5-3절이 먼저다.
- `sdkmanager`가 Java를 찾지 못한다: `JAVA_HOME`을 JDK 폴더로 지정하고 다시 실행한다 (5-2절).
- 에뮬레이터가 아주 느리거나 켜지지 않는다: 가속을 못 쓰는 상태다 (6-1절).
- 방금 설치한 명령을 못 찾는다: 설치 전에 열어 둔 터미널이다. 새 터미널에서 다시 확인하거나 전체 경로로 실행한다.
- 첫 `flutter run`이 오래 걸린다: 정상이다. 두 번째부터 빨라진다.
- 첫 빌드가 Kotlin 컴파일에서 경로의 뿌리가 다르다는 오류("different roots")로 실패한다: 프로젝트와 패키지 캐시가 서로 다른 드라이브에 있을 때 난다.
  `android/gradle.properties`에 `kotlin.incremental=false`를 넣고 다시 빌드한다. 이 변경은 프로젝트에 남으니 사용자에게 알린다.
- `flutter emulators --create`가 쓸 수 있는 이미지가 없다고 한다: `avdmanager`로 만든다 (6-2절).

## 11) iOS
- iOS 빌드와 시뮬레이터는 macOS와 Xcode가 있어야 한다. Windows에서는 할 수 없다.
- 이 문서는 iOS의 준비 순서를 다루지 않는다. macOS에서는 `flutter doctor -v`의 안내를 따른다.

## 12) 끝나고 알릴 것
- 무엇을 설치했는지와 놓인 위치 (Java, SDK 폴더, 에뮬레이터 이미지. 에뮬레이터 기기는 사용자 폴더의 `.android\avd`에 만들어진다)
- 파일이 에이전트를 실행한 앱의 전용 폴더에 놓였다면 그 사실과 실제 경로. 사용자의 다른 터미널에서는 보이지 않는다는 것도 함께 알린다.
- `flutter config`로 바꾼 설정
- 확인한 것과 확인하지 못한 것 (예: 에뮬레이터에서는 확인했고 실제 폰에서는 하지 않았다)
- 사용자가 직접 해야 해서 남은 일이 있으면 그것
