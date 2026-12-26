# frida-ios-android

## 문서 작성 규칙

- Markdown 볼드(별표 두 개)는 쓰지 않습니다. 일부만 굵게 강조하는 건 의미가 없어서 일반 텍스트로 씁니다.
- 강조가 필요하면 문장 자체로 명확하게 씁니다. 경로, 값, 코드는 백틱으로 감싸 구분합니다.
- Markdown 표는 쓰지 않습니다. 가독성이 떨어지므로 목록이나 문장으로 씁니다.
- 코드 펜스에는 언어를 붙입니다. 일반 셸 명령은 `bash`, zsh 설정이나 zsh 전용 예시는 `zsh`, Python 코드는 `python`, JavaScript는 `js`, Windows PowerShell은 `powershell`, 명령이나 코드가 아닌 출력·설명은 `text`로 씁니다.
- `sh` 대신 `bash`를 쓰고, 셸 설정은 파일 형식에 맞는 셸(`zsh` 등)로 표시합니다.
- 명령어는 한 줄로 씁니다. 줄바꿈용 역슬래시를 붙이지 않습니다.
- 이 규칙은 저장소의 모든 `.md` 파일에 적용합니다.
- 플랫폼 폴더와 경로는 소문자로 씁니다(예: `android`, `ios`).
- Code comments in `.js` and `.py` files are in English. User-facing strings and argparse help in those files are also English. Documentation and chat can be Korean.

## 지도

- [android](android/README.md) — Android 인덱스/환경
- [android/basics](android/basics/README.md) — frida-server/USB 공통 준비
- [android/frida.md](android/frida.md) — Frida 명령줄/대화형 환경/실행
- [attach](android/basics/attach/attach.md), [spawn](android/basics/spawn/spawn.md) — 방식별 절차
- [jadx](android/jadx/README.md) — 안드로이드 앱 디컴파일과 jadx-gui 사용법
- [ios](ios/README.md) — iOS 인덱스
- [ios/basics](ios/basics/README.md) — iOS 네트워크/Frida/Burp 튜토리얼

## 실행 환경

iOS용 Frida CLI와 Python 바인딩은 pipx venv에 있고 `fridapy` alias는 그 Python을 가리킵니다. android는 전역 site-packages의 frida 17.5.2를 씁니다. PATH에 `/Users/pf/Library/Python/3.9/bin`이 먼저라서 `frida`/`frida-ps` CLI도 17.5.2를 씁니다. Android는 frida CLI로 스폰/어태치하고, 필요하면 선택 러너 `/usr/bin/python3`(3.9.6)의 `android/basics/attach/JSInjector_attach.py`와 `android/basics/spawn/JSInjector_spawn.py`를 씁니다. `python3`라는 이름은 zsh 로그인 셸에서 Homebrew 3.15를 잡을 수 있고 그쪽에는 frida가 없으므로, Frida 러너에는 절대 경로를 씁니다. Frida는 Android와 iOS 모두 17.5.2로 맞추고, 버전별 분기는 두지 않습니다. 상세 설치와 서버 업로드는 [android/README](android/README.md), [android/basics/README](android/basics/README.md)를 봅니다.

android는 frida 17.5.2로 고정합니다. 17.6.0 이상은 삼성 android 9에서 frida-server 세그폴트 회귀가 있어 쓰지 않습니다(`frida/frida#3715`). iOS도 같은 17.5.2를 씁니다.

## 명령 예시 값

문서의 명령 예시는 이 환경의 목데이터다. `ce10171ad14cbc1501`은 S7 시리얼, `jakhar.aseem.diva`는 DIVA 패키지, `30983`은 예시 PID다. 실제 값은 `adb devices`, `pidof`, 패키지명으로 바꾼다.

## 폴더 구조

`android`와 `ios`는 대칭 구조입니다. android `basics`는 `attach/`, `spawn/`, `button-hooking/`, `jni-hook/`, `ssl-pinning/`에 스크립트와 문서를, `cutter/`에 디스어셈블리 읽기 문서를 두고, iOS `basics`는 파일 목록으로 둡니다. `android/jadx`는 APK(Android Application Package) 디컴파일 문서입니다. 루트에는 README와 공통 규칙만 둡니다.