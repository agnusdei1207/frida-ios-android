# Android Frida 명령

복붙해서 쓰는 명령입니다. Android는 frida 17.5.2로 고정합니다. 17.6.0부터 삼성 Android 9에서 frida-server가 세그폴트로 죽는 회귀가 있어서(`frida/frida#3715`) 17.5.2가 마지막 정상 버전입니다. 클라이언트와 기기 서버를 둘 다 17.5.2로 맞춥니다. 실행 환경은 루트 [README](../README.md)의 실행 환경 항목을 따릅니다.

## 변수

```bash
# 버전과 서버 파일명
VERSION=17.5.2
PID=18554
SERVER="frida-server-$VERSION-android-arm64"
```

PID를 확인합니다.

```bash
# PID 확인
frida-ps -D ce10171ad14cbc1501 -ai
# 또는
adb shell 'su -c "pidof jakhar.aseem.diva"'
```

앱을 다시 실행하면 PID가 바뀝니다. 스폰을 쓰면 PID는 스폰 출력에서 받습니다.

## 전역 설치 (17.5.2)
Android 클라이언트는 17.5.2로 고정하고, 프로젝트 venv 대신 사용자 전역 site-packages에 설치합니다. frida-tools 14.5.x는 Frida 17.5.x를 지원합니다.

```bash
# 전역 설치
python3 -m pip install --user 'frida==17.5.2' 'frida-tools==14.5.2'
```

```bash
# 설치 확인
/Users/pf/Library/Python/3.9/bin/python -c "import frida; print(frida.__version__)"
```

이 경로에 `frida`, `frida-ps`가 생기므로 `.zshrc`에서 PATH 앞에 둡니다.

```zsh
# .zshrc에 추가
export PATH="/Users/pf/Library/Python/3.9/bin:$PATH"
```

새 셸에서 `frida --version`이 17.5.2인지 확인합니다. pipx의 frida 17.32.1은 iOS용이며, 이 PATH가 우선하면 CLI가 17.5.2로 바뀝니다. iOS CLI를 명시적으로 쓸 때는 pipx 경로를 직접 지정합니다.

## 기기 서버 같은 버전으로

```bash
# 내려서 풀기
curl -L -o "$SERVER.xz" "https://github.com/frida/frida/releases/download/$VERSION/$SERVER.xz"
xz -dk "$SERVER.xz"
# 밀고 실행
adb push "$SERVER" /data/local/tmp/
adb shell "su -c 'cd /data/local/tmp && chmod 755 ./$SERVER && nohup ./$SERVER &'"
# 확인
adb shell "su -c 'ps -A -o pid,comm | grep frida'"
```

기기에서 `ps`만 치면 toybox가 일부 프로세스만 보여줍니다. 서버 확인은 `ps -A`로 합니다. `pidof "$SERVER"`도 됩니다.

## attach

```bash
# basics로 이동
cd ~/workspace/frida-ios-android/Android/basics
# attach 실행
/usr/bin/python3 JSInjector_attach.py --script attach/attach.js --pid "$PID" --device ce10171ad14cbc1501
```

`Attach Complete`가 나오면 성공입니다. 종료는 Ctrl-D입니다. 스크립트 경로는 현재 작업 폴더 기준이라 basics에서 `attach/attach.js`로 읽힙니다.

## spawn

```bash
# 실행 중인 앱이 있으면 종료
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
# 스폰
cd ~/workspace/frida-ios-android/Android/basics
frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l spawn/spawn.js
```

`spawned pid=<PID>`가 나오면 스폰된 프로세스에 스크립트가 로드된 것입니다. `--pause`를 붙이면 시작 직후 멈춘 상태로 둡니다.

## 연결 오류
- 서버에 붙지 않으면 기기에서 서버 프로세스를 확인합니다. 없으면 [basics](basics/README.md)의 서버 단계로 돌아갑니다.

```bash
adb -s ce10171ad14cbc1501 shell 'su -c "ps -A -o pid,comm | grep frida"'
```

`need Gadget to attach on jailed Android`나 `ServerNotRunningError: ... closed`가 보통 이 경우입니다.

- `unable to detect RSD port`가 나오면 USB에 아이폰이 같이 연결돼 러너가 아이폰을 먼저 잡은 것입니다. 아이폰을 분리하거나 `--device`로 Android 시리얼을 넘깁니다.
- `ModuleNotFoundError: No module named 'frida'`가 나면 러너가 다른 Python을 보고 있습니다. 확인은 아래 명령으로 합니다.

```bash
/usr/bin/python3 -c "import frida; print(frida.__version__)"
```

- 클라이언트와 기기 서버 버전이 다르면 스크립트 로드에서 실패할 수 있습니다. 둘 다 17.5.2인지 확인합니다. `--device` 없이 기본 USB를 잡으면 다른 기기를 잡을 수 있으니 시리얼을 지정합니다.