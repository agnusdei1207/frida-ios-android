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

## 지도

- [android](android/README.md) — Android 인덱스/환경
- [android/basics](android/basics/README.md) — frida-server/USB 공통 준비
- [android/frida.md](android/frida.md) — Frida CLI/REPL/환경
- [attach](android/basics/attach/attach.md), [spawn](android/basics/spawn/spawn.md) — 방식별 절차
- [ios](ios/README.md) — iOS 인덱스
- [ios/basics](ios/basics/README.md) — iOS 네트워크/Frida/Burp 튜토리얼

## 실행 환경

iOS용 Frida CLI와 Python 바인딩은 pipx venv에 있고 `fridapy` alias는 그 Python을 가리킵니다. android는 전역 site-packages의 frida 17.5.2를 씁니다. PATH에 `/Users/pf/Library/Python/3.9/bin`이 먼저라서 `frida`/`frida-ps` CLI도 17.5.2를 씁니다. 러너는 `/usr/bin/python3`(3.9.6)입니다. 상세 설치와 서버 업로드는 [android/README](android/README.md), [android/basics/README](android/basics/README.md)를 봅니다.

android는 frida 17.5.2로 고정합니다. 17.6.0 이상은 삼성 android 9에서 frida-server 세그폴트 회귀가 있어 쓰지 않습니다(`frida/frida#3715`).

## 폴더 구조

`android`와 `ios`는 대칭 구조입니다. android `basics`는 `attach/`와 `spawn/`에 스크립트와 문서를 두고, iOS `basics`는 파일 목록으로 둡니다. 루트에는 README와 공통 규칙만 둡니다.
