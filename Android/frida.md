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

## Android 전용 venv

Android 클라이언트는 17.5.2로 고정하고 저장소 안 `Android/.venv`에 둡니다. `fridapy-android` alias가 이 venv의 Python을 가리킵니다. `Android/.venv`는 `.gitignore`에 들어 있어 커밋되지 않습니다.

```
python3 -m venv ~/workspace/frida-ios-android/Android/.venv
```

```
~/workspace/frida-ios-android/Android/.venv/bin/pip install frida==17.5.2
```

```
~/workspace/frida-ios-android/Android/.venv/bin/python -c "import frida; print(frida.__version__)"
```

전역 pipx의 `frida` CLI는 iOS용으로 유지합니다. Android 클라이언트와 서버는 17.5.2에서 올리지 않습니다.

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
fridapy-android JSInjector_attach.py --script "$SCRIPT" --pid "$PID"
```

`Attach Complete`가 나오면 성공입니다. 종료는 Ctrl-D입니다.

`ModuleNotFoundError: No module named 'frida'`는 시스템 `python3`로 실행했을 때 납니다. `need Gadget to attach on jailed Android`는 기기에서 서버가 안 떠 있을 때 납니다.

아이폰이 USB에 같이 연결돼 있으면 Python 러너의 기본 USB 선택이 아이폰을 잡고 `unable to detect RSD port`가 납니다. 아이폰을 분리하거나 `adb devices` 시리얼을 `--device`로 넘깁니다.

```
fridapy-android JSInjector_attach.py --script "$SCRIPT" --pid "$PID" --device ce10171a79d3101204
```
