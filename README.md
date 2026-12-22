# frida-ios-android

## 문서 작성 규칙

- Markdown 볼드(별표 두 개)는 쓰지 않습니다. 일부만 굵게 강조하는 건 의미가 없어서 일반 텍스트로 씁니다.
- 강조가 필요하면 문장 자체로 명확하게 씁니다. 경로, 값, 코드는 백틱으로 감싸 구분합니다.
- Markdown 표는 쓰지 않습니다. 가독성이 떨어지므로 목록이나 문장으로 씁니다.
- 코드 펜스에는 언어를 붙입니다. 일반 셸 명령은 `bash`, zsh 설정이나 zsh 전용 예시는 `zsh`, Python 코드는 `python`, JavaScript는 `js`, Windows PowerShell은 `powershell`, 명령이나 코드가 아닌 출력·설명은 `text`로 씁니다.
- `sh` 대신 `bash`를 쓰고, 셸 설정은 파일 형식에 맞는 셸(`zsh` 등)로 표시합니다.
- 명령어는 한 줄로 씁니다. 줄바꿈용 역슬래시를 붙이지 않습니다.
- 이 규칙은 저장소의 모든 `.md` 파일에 적용합니다.

## 실행 환경

iOS용 Frida CLI와 Python 바인딩은 pipx의 frida-tools venv에 있고 `fridapy` alias는 그 Python을 가리킵니다. Android는 frida 17.5.2로 고정하며 프로젝트 venv 대신 사용자 전역 site-packages에 설치했습니다. PATH에서 `/Users/pf/Library/Python/3.9/bin`이 먼저라서 `frida`/`frida-ps` CLI도 17.5.2를 씁니다. iOS CLI를 명시적으로 쓸 때는 `~/.local/bin/frida-ps`처럼 pipx 경로를 직접 지정합니다.

Android는 frida 17.5.2로 고정합니다. frida 17.6.0부터 삼성 Android 9에서 frida-server가 세그폴트로 죽는 회귀가 있어서(`frida/frida#3715`) 17.5.2가 마지막 정상 버전입니다. 클라이언트와 기기 서버를 둘 다 17.5.2로 맞추기 위해 `pip install --user 'frida==17.5.2' 'frida-tools==14.5.2'`로 전역 설치하고, `fridapy-android` alias는 제거했습니다. `Android/.venv`는 삭제했습니다.

`~/.zshrc`에 등록한 Android 경로는 한 줄입니다.

```zsh
export PATH="/Users/pf/Library/Python/3.9/bin:$PATH"
```

전역 설치 명령은 다음과 같습니다.

```bash
python3 -m pip install --user 'frida==17.5.2' 'frida-tools==14.5.2'
```

러너는 `/usr/bin/python3`(3.9.6)로 실행함. 이 인터프리터에 frida 17.5.2가 있음. PATH의 `python3`가 다른 버전이면 `ModuleNotFoundError`가 남. 확인: `/usr/bin/python3 -c "import frida; print(frida.__version__)"`.

Android 실행 예는 다음과 같습니다.

```bash
cd ~/workspace/frida-ios-android/Android/basics
/usr/bin/python3 JSInjector_attach.py --script attach/attach.js --pid 18554
```

버전 확인은 아래 두 명령으로 합니다. Android는 `frida --version`과 `/usr/bin/python3 -c "import frida; print(frida.__version__)"`가 17.5.2인지 봅니다. iOS는 pipx 경로를 직접 지정합니다. 기기의 frida-server도 각 플랫폼 클라이언트와 같은 버전으로 맞춥니다.

```bash
frida --version
/usr/bin/python3 -c "import frida; print(frida.__version__)"
```

Android 서버 버전을 맞추는 명령은 `Android/frida.md`, iOS는 `ios/frida.md`에 있습니다. Android 쪽은 17.5.2에서 올리지 않습니다.

S7에서 frida-server를 내려서 실행하고 PID를 확인해 attach하는 명령은 다음과 같음. 시리얼은 S7 기준이고 루트로 실행함.

```bash
cd ~/Downloads
curl -L -o frida-server-17.5.2-android-arm64.xz "https://github.com/frida/frida/releases/download/17.5.2/frida-server-17.5.2-android-arm64.xz"
xz -dk frida-server-17.5.2-android-arm64.xz
adb -s ce10171ad14cbc1501 push frida-server-17.5.2-android-arm64 /data/local/tmp/
adb -s ce10171ad14cbc1501 shell "su -c 'cd /data/local/tmp && chmod 755 ./frida-server-17.5.2-android-arm64 && nohup ./frida-server-17.5.2-android-arm64 >/data/local/tmp/frida-server.log 2>&1 &'"
adb -s ce10171ad14cbc1501 shell 'su -c "ps -A -o pid,comm | grep frida"'
```

USB 기기가 여러 개면 `frida-ps -Uai`가 엉뚱한 기기를 잡을 수 있음. S7을 지정하면:

```bash
frida-ps -D ce10171ad14cbc1501 -ai
```

DIVA를 실행한 뒤 PID를 확인하고 attach함.

```bash
adb -s ce10171ad14cbc1501 shell 'su -c "pidof jakhar.aseem.diva"'
cd ~/workspace/frida-ios-android/Android/basics
/usr/bin/python3 JSInjector_attach.py --script attach/attach.js --pid <PID> --device ce10171ad14cbc1501
```

스폰은 실행 중인 앱을 먼저 종료한 뒤 같은 폴더에서 합니다.

```bash
# 실행 중인 앱 종료
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
# 스폰
cd ~/workspace/frida-ios-android/Android/basics
frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l spawn/spawn.js
```

스폰되면 `spawned pid=<PID>`가 출력됩니다.

## 폴더 구조

`Android`와 `ios`는 대칭 구조입니다. 양쪽 모두 `README.md`, `frida.md`, `basics/README.md`를 둡니다. Android `basics`는 `attach/`와 `spawn/`에 스크립트와 문서를 두고 공통 attach 러너 `JSInjector_attach.py`를 루트에 둡니다. iOS `basics`는 파일 목록으로 두고 `iOS_JSInjector_attach.py`, `iOS_JSInjector_spawn.py`를 둡니다.

Frida 설치와 버전 명령은 각 플랫폼의 `frida.md`에, 실행 흐름은 플랫폼 `README.md`와 방식별 폴더 문서에, 기기 준비는 `basics/README.md`에 나눠 적었습니다.

Android에는 루팅 문서 `rooting/`이 있고, iOS에는 `advanced/`, `brida/`, `jailbreak/`가 추가로 있습니다. 루트에는 README만 두고 공통 실행 환경과 문서 규칙만 적어둡니다.
