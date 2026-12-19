# Android Frida 명령

복붙해서 쓰는 명령입니다. Android는 frida 17.5.2로 고정합니다. frida 17.6.0부터 삼성 Android 9에서 frida-server가 세그폴트로 죽는 회귀가 있어서(`frida/frida#3715`) 17.5.2가 마지막 정상 버전입니다. 클라이언트와 기기 서버를 둘 다 17.5.2로 맞춥니다. 실행 환경은 루트 [README](../README.md)의 실행 환경 항목입니다.

## 변수

```
VERSION=17.5.2
PID=18554
SCRIPT=attach.js
SERVER="frida-server-$VERSION-android-arm64"
```

`PID`는 `frida-ps -Uai` 또는 `adb shell 'su -c "pidof jakhar.aseem.diva"'`로 확인합니다. 앱을 다시 실행하면 PID가 바뀝니다.

## 전역 설치 (17.5.2)

Android 클라이언트는 17.5.2로 고정하고, 프로젝트 venv 대신 사용자 전역 site-packages에 설치합니다. frida-tools 14.5.x는 Frida 17.5.x를 지원합니다.

```
python3 -m pip install --user 'frida==17.5.2' 'frida-tools==14.5.2'
```

```
/Users/pf/Library/Python/3.9/bin/python -c "import frida; print(frida.__version__)"
```

이 경로에 `frida`, `frida-ps`가 생기므로 `.zshrc`에서 PATH 앞에 둡니다.

```
export PATH="/Users/pf/Library/Python/3.9/bin:$PATH"
```

새 셸에서 `frida --version`이 17.5.2인지 확인합니다. pipx의 frida 17.32.1은 iOS용이며, 이 PATH가 우선하면 CLI가 17.5.2로 바뀝니다. iOS CLI를 명시적으로 쓸 때는 pipx 경로를 직접 지정합니다.

## 기기 서버 같은 버전으로

```
curl -L -o "$SERVER.xz" "https://github.com/frida/frida/releases/download/$VERSION/$SERVER.xz"
xz -dk "$SERVER.xz"
adb push "$SERVER" /data/local/tmp/
adb shell "su -c 'cd /data/local/tmp && chmod 755 ./$SERVER && nohup ./$SERVER &'"
adb shell "su -c 'ps -A -o pid,comm | grep frida'"
```

기기에서 `ps`만 치면 toybox가 일부 프로세스만 보여줍니다. 서버 확인은 `ps -A`로 합니다. `pidof "$SERVER"`도 됩니다.

## attach

```
cd ~/workspace/frida-ios-android/Android/basics
python3 JSInjector_attach.py --script "$SCRIPT" --pid "$PID"
```

`Attach Complete`가 나오면 성공입니다. 종료는 Ctrl-D입니다.

전역 설치가 빠지면 `ModuleNotFoundError: No module named 'frida'`가 납니다. `need Gadget to attach on jailed Android`는 기기에서 서버가 안 떠 있을 때 납니다.

아이폰이 USB에 같이 연결돼 있으면 Python 러너의 기본 USB 선택이 아이폰을 잡고 `unable to detect RSD port`가 납니다. 아이폰을 분리하거나 `adb devices` 시리얼을 `--device`로 넘깁니다.

```
python3 JSInjector_attach.py --script "$SCRIPT" --pid "$PID" --device ce10171a79d3101204
```
