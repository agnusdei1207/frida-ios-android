# frida-ios-android

## 문서 작성 규칙

- Markdown 볼드(별표 두 개)는 쓰지 않습니다. 일부만 굵게 강조하는 건 의미가 없어서 일반 텍스트로 씁니다.
- 강조가 필요하면 문장 자체로 명확하게 씁니다. 경로, 값, 코드는 백틱으로 감싸 구분합니다.
- Markdown 표는 쓰지 않습니다. 가독성이 떨어지므로 목록이나 문장으로 씁니다.
- 명령어는 한 줄로 씁니다. 줄바꿈용 역슬래시를 붙이지 않습니다.
- 이 규칙은 저장소의 모든 `.md` 파일에 적용합니다.

## 실행 환경

Frida CLI와 iOS용 Python 바인딩은 pipx로 설치한 `frida-tools` venv에 들어 있습니다. `frida-ps`, `frida` 같은 CLI는 `~/.local/bin`에 노출돼 있어서 그대로 씁니다. `fridapy` alias는 이 pipx venv의 Python을 가리키고 iOS 러너에서 씁니다.

Android는 frida 17.5.2로 고정합니다. frida 17.6.0부터 삼성 Android 9에서 frida-server가 세그폴트로 죽는 회귀가 있어서(`frida/frida#3715`) 17.5.2가 마지막 정상 버전입니다. 클라이언트와 기기 서버를 둘 다 17.5.2로 맞추기 위해 Android 전용 venv를 저장소 안 `Android/.venv`에 두고 `fridapy-android` alias로 실행합니다. `Android/.venv`는 `.gitignore`에 들어 있어 커밋되지 않습니다.

`~/.zshrc`에 등록된 alias는 다음 두 줄입니다.

```
alias fridapy='"$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python"'
alias fridapy-android='"$HOME/workspace/frida-ios-android/Android/.venv/bin/python"'
```

Android venv를 새로 만들 때는 아래 명령을 씁니다.

```
python3 -m venv ~/workspace/frida-ios-android/Android/.venv
~/workspace/frida-ios-android/Android/.venv/bin/pip install frida==17.5.2
```

시스템 `python3`로 러너를 실행하면 `ModuleNotFoundError: No module named 'frida'`가 납니다. Python 러너는 각 플랫폼에 맞는 alias로 실행합니다.

Android 실행 예는 다음과 같습니다.

```
cd ~/workspace/frida-ios-android/Android/basics
fridapy-android JSInjector_attach.py --script attach.js --pid 18554
```

버전 확인은 아래 두 명령으로 합니다. Android는 `fridapy-android`가 17.5.2를 가리키고, iOS는 전역 pipx가 현재 버전을 가리킵니다. 기기의 frida-server도 각 플랫폼 클라이언트와 같은 버전으로 맞춥니다.

```
frida --version
fridapy-android -c "import frida; print(frida.__version__)"
```

Android 서버 버전을 맞추는 명령은 `Android/frida.md`, iOS는 `ios/frida.md`에 있습니다. Android 쪽은 17.5.2에서 올리지 않습니다.

## 폴더 구조

`Android`와 `ios`는 대칭 구조입니다. 양쪽 모두 `README.md`, `frida.md`, `basics/README.md`, `basics/attach.js`를 둡니다. 기본 attach 러너는 Android가 `JSInjector_attach.py`, iOS가 `iOS_JSInjector_attach.py`입니다.

Frida 설치와 버전 명령은 각 플랫폼의 `frida.md`에, 실행 흐름은 `README.md`에, 기기 준비는 `basics/README.md`에 나눠 적었습니다.

Android에는 루팅 문서 `rooting/`이 있고, iOS에는 `advanced/`, `brida/`, `jailbreak/`가 추가로 있습니다. 루트에는 README만 두고 공통 실행 환경과 문서 규칙만 적어둡니다.
