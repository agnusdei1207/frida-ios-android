# jadx

jadx는 APK(Android Application Package)나 DEX(Dalvik Executable) 파일을 Java 소스로 디컴파일하는 도구입니다. `jadx`는 명령줄 버전이고, `jadx-gui`는 코드와 검색 결과를 화면에서 보는 그래픽 사용자 인터페이스(GUI, graphical user interface)입니다. 앱 화면에 보이는 문자열이나 서버 주소를 먼저 찾아 그 주변 코드를 읽을 때 씁니다. Frida로 후킹하기 전에 대상 클래스나 메서드를 확인하는 용도로도 씁니다. 디컴파일 결과는 일부 코드가 깨질 수 있으므로 100% 복원이라고 보지 않습니다.

## 설치

macOS에서는 Homebrew로 설치합니다. 이 명령은 `jadx`와 `jadx-gui`를 함께 설치합니다.

```bash
brew install jadx
```

릴리스 빌드로 설치하려면 GitHub releases에서 최신 `jadx-<version>.zip`을 받아 압축을 풉니다. 압축을 푼 폴더의 `bin`에 `jadx`와 `jadx-gui`가 있습니다. 64비트 Java 11 이상이 필요하고, `with-jre`가 붙은 Windows 번들은 자체 Java를 포함합니다. macOS나 Linux에서 실행 권한이 없으면 다음 명령으로 줍니다.

```bash
chmod +x bin/jadx-gui
```

macOS나 Linux에서는 `./bin/jadx-gui`로 실행합니다. Windows에서는 `bin/jadx-gui.bat`을 더블클릭하거나 `jadx-gui-<version>.exe`를 실행합니다. `bin` 폴더를 PATH(실행 파일을 찾는 경로)에 추가하면 어느 폴더에서든 `jadx-gui <apk>`로 실행할 수 있습니다.

## 실행

APK를 바로 열려면 파일 경로를 인자로 줍니다.

```bash
jadx-gui /path/to/app.apk
```

인자 없이 `jadx-gui`만 실행하면 파일을 열지 않은 상태로 뜹니다. APK를 창에 끌어다 놓거나 `Ctrl+O`(파일 열기)로 엽니다.

명령줄로 소스를 폴더에 뽑으려면 다음 명령을 씁니다.

```bash
jadx -d /path/to/output /path/to/app.apk
```

`-d`(--output-dir)는 출력 폴더입니다. 구조를 따라가며 보려면 GUI 쪽이 편합니다.

## 화면 탐색과 검색

- 왼쪽 트리는 패키지와 클래스, 리소스, 매니페스트를 보여 줍니다. 클래스를 누르면 코드 탭이 열립니다.
- 전체 검색은 `Ctrl+Shift+F`입니다. 앱 화면에 보이는 문자열, 에러 메시지, 서버 주소처럼 실제 값을 검색하면 원하는 클래스로 빨리 갑니다. 결과를 클릭하면 그 코드로 이동합니다.
- 현재 탭에서만 찾을 때는 `Ctrl+F`를 씁니다.
- 이름으로 클래스를 찾을 때는 `Ctrl+N`을 씁니다.
- 정의로 이동할 때는 심볼에 커서를 두고 `D` 또는 `Ctrl`+클릭을 씁니다. 뒤로 가기는 `Esc`입니다.
- 사용 위치를 찾을 때는 심볼에 커서를 두고 `X`를 누릅니다. 그 심볼이 호출되는 위치가 목록으로 나옵니다. 문자열이나 엔드포인트에서 코드 쪽으로 거슬러 올라갈 때 씁니다.
- Java와 smali(Dalvik 바이트코드의 텍스트 표현)를 전환할 때는 `Tab`을 누릅니다. 디컴파일 결과가 깨졌을 때 원본 바이트코드를 봅니다.

## 사용 흐름

1. APK를 `jadx-gui`로 엽니다.
2. `Ctrl+Shift+F`로 앱 화면에 보이는 문자열이나 서버 주소를 검색합니다.
3. 결과에서 클래스를 열고, 심볼에서 `X`로 호출 위치를 따라갑니다.
4. 확인한 클래스나 메서드 이름을 Frida 훅에 씁니다. 실행 방법은 [attach/attach.md](../basics/attach/attach.md)와 [spawn/spawn.md](../basics/spawn/spawn.md)를 봅니다.

## 화면 예시

`jadx-gui`의 창 구성, 코드 보기, 텍스트 검색 결과는 아래 이미지에 모았다.

![jadx-gui 창 구성](images/01-jadx-main-window.png)

왼쪽의 APK 트리와 위쪽 메뉴와 검색 입력을 보여 준다. `DivaApplication.apk`를 열고 `Text search`, `Class search`, `Comment search` 중 무엇을 쓸지 고를 수 있다.

![HardcodeActivity 코드](images/02-jadx-code-hardcodeactivity.png)

`jakhar.aseem.diva.HardcodeActivity`의 `access(View)` 메서드다. EditText 값을 `"vendorsecretkey"`와 비교해 성공과 실패 Toast를 띄운다. 비밀 키가 코드에 그대로 있는 예다.

![검색 결과](images/03-jadx-search-results.png)

`"Access denied! See you in hell :D"`를 전체 검색한 결과다. `Hardcode2Activity.access`와 `HardcodeActivity.access`가 잡히고, 결과를 눌러 코드로 이동할 수 있다.

난독화된 앱은 클래스 이름이 의미 없이 바뀌므로 트리를 훑기보다 검색으로 찾는 편이 빠릅니다.