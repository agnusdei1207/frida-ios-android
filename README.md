# frida-ios-android

## 문서 작성 규칙

- Markdown 볼드(별표 두 개)는 쓰지 않습니다. 일부만 굵게 강조하는 건 의미가 없어서 일반 텍스트로 씁니다.
- 강조가 필요하면 문장 자체로 명확하게 씁니다. 경로, 값, 코드는 백틱으로 감싸 구분합니다.
- Markdown 표는 쓰지 않습니다. 가독성이 떨어지므로 목록이나 문장으로 씁니다.
- 코드 펜스에는 언어를 붙입니다. 일반 셸 명령은 `bash`, zsh 설정이나 zsh 전용 예시는 `zsh`, Python 코드는 `python`, JavaScript는 `js`, Windows PowerShell은 `powershell`, 명령이나 코드가 아닌 출력·설명은 `text`로 씁니다.
- `sh` 대신 `bash`를 쓰고, 셸 설정은 파일 형식에 맞는 셸(`zsh` 등)로 표시합니다.
- 명령어는 한 줄로 씁니다. 줄바꿈용 역슬래시를 붙이지 않습니다.
- 영문 용어의 한글 발음 표기를 괄호에 넣거나 본문에 쓰지 않습니다. 영어 용어를 한글로 읽어 적은 형태도 금지하며, 용어는 원래 표기 그대로 씁니다.
- 설명에서는 약어를 첫 사용 시 영문 풀네임과 함께 씁니다(예: Android Runtime(ART)). 약어의 한글 발음 표기는 쓰지 않습니다.
- 명령어/코드 블록에는 약어 풀네임 설명을 넣지 않고 실제 명령만 씁니다.
- 이 규칙은 저장소의 모든 `.md` 파일에 적용합니다.
- 문서 설명은 간결하게 씁니다. 같은 내용을 반복하거나 장황하게 늘리지 않습니다.
- 플랫폼 폴더와 경로는 소문자로 씁니다(예: `android`, `ios`).
- 폴더와 파일명은 영문 소문자와 하이픈을 기본으로 씁니다(예: `android`, `burp-suite`).
- Code comments in `.js` and `.py` files are in English. User-facing strings and argparse help in those files are also English. Documentation and chat can be Korean.

## 지도

- [android](android/README.md) — Android 인덱스/환경
- [android/frida-server.md](android/frida-server.md) — frida-server/USB 공통 준비
- [android/frida.md](android/frida.md) — Frida 명령줄/대화형 환경/실행
- [attach](android/attach/attach.md), [spawn](android/spawn/spawn.md) — 방식별 절차
- [brida](android/brida/README.md) — Burp Brida/Frida 설정
- [button-hooking](android/button-hooking/README.md), [jni-hook](android/jni-hook/README.md), [ssl-pinning](android/ssl-pinning/README.md) — 후킹/우회 예시
- [jadx](android/jadx/README.md) — 안드로이드 앱 디컴파일과 jadx-gui 사용법
- [android-tool-guide](android/android-tool-guide.md) — APK 빌드/해체와 JADX, Apktool, Smali, 서명, Ghidra/Cutter 정리
- [burp-suite](android/burp-suite/README.md) — 루트 기기에서 tcpdump 캡처/mitm relay/Burp Suite 연결
- [ios](ios/README.md) — iOS 인덱스
- [ios/basics](ios/basics/README.md) — iOS 네트워크/Frida/Burp 튜토리얼

## 실행 환경

android와 iOS 모두 `/usr/bin/python3`(3.9.6)와 user site-packages(`~/Library/Python/3.9/lib/python/site-packages`)의 frida 17.5.2, frida-tools 14.5.2, Pyro4 4.82를 씁니다. `fridapy` alias도 `/usr/bin/python3`를 가리킵니다. PATH에 `/Users/pf/Library/Python/3.9/bin`이 먼저라서 `frida`/`frida-ps` CLI도 17.5.2를 씁니다. Android는 frida CLI로 스폰/어태치하고, 필요하면 선택 러너 `/usr/bin/python3`(3.9.6)의 `android/attach/JSInjector_attach.py`와 `android/spawn/JSInjector_spawn.py`를 씁니다. `python3`라는 이름은 zsh 로그인 셸에서 Homebrew 3.15를 잡을 수 있고 그쪽에는 frida가 없으므로, Frida 러너에는 절대 경로를 씁니다. Frida는 Android와 iOS 모두 17.5.2로 맞추고, 버전별 분기는 두지 않습니다. 상세 설치와 서버 업로드는 [android/README](android/README.md), [android/frida-server.md](android/frida-server.md)를 봅니다.

android는 frida 17.5.2로 고정합니다. 17.6.0 이상은 삼성 android 9에서 frida-server 세그폴트 회귀가 있어 쓰지 않습니다(`frida/frida#3715`). iOS도 같은 17.5.2를 씁니다.

## 명령 예시 값

문서의 명령 예시는 이 환경의 목데이터다. `ce10171ad14cbc1501`은 S7 시리얼, `jakhar.aseem.diva`는 DIVA 패키지, `30983`은 예시 PID다. 실제 값은 `adb devices`, `pidof`, 패키지명으로 바꾼다.

## 폴더 구조

`android`는 `attach/`, `spawn/`, `button-hooking/`, `jni-hook/`, `ssl-pinning/`, `brida/`, `cutter/`, `jadx/`, `rooting/`을 루트에 플랫하게 두고, iOS는 `basics/` 아래에 문서와 스크립트를 둡니다. `android/jadx`는 APK(Android Application Package) 디컴파일 문서입니다. 루트에는 README와 공통 규칙만 둡니다.