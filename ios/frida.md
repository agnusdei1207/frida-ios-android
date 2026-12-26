# iOS Frida 명령

복붙해서 쓰는 명령입니다. 바뀔 수 있는 값은 변수로 뺐고, 버전은 숫자를 쓰지 않고 `frida --version`에서 가져옵니다. `fridapy` alias(`/usr/bin/python3`)와 실행 환경은 루트 [README](../README.md)의 실행 환경 항목입니다.

## 변수

```bash
HOST=192.168.2.3
BUNDLE=com.example.app
PID=689
SCRIPT=diagnose_all.js
```

`BUNDLE`과 `PID`는 `frida-ps -H "$HOST:27042" -ai`로 확인합니다.

## frida 버전

```bash
/usr/bin/python3 -c "import frida; print(frida.__version__)"
frida --version
```

둘 다 17.5.2여야 합니다. 버전을 바꿀 때도 17.5.2로 고정합니다.

```bash
/usr/bin/python3 -m pip install --user frida==17.5.2
```

## 기기 서버 재시작

기기는 Sileo에서 `frida --version`이 나온 버전과 같은 Frida 패키지를 설치합니다. 패키지를 올린 뒤 SSH로 서버를 다시 띄웁니다.

```bash
ssh root@$HOST 'killall frida-server; /var/jb/usr/sbin/frida-server -l 0.0.0.0:27042 &'
ssh root@$HOST 'ps aux | grep frida-server'
nc -z -G 2 "$HOST" 27042
```

## attach

```bash
cd ~/workspace/frida-ios-android/ios/basics
fridapy iOS_JSInjector_attach.py --script "$SCRIPT" --pid "$PID" --host "$HOST:27042"
```

spawn은 bundle id로 실행합니다.

```bash
fridapy iOS_JSInjector_spawn.py --script "$SCRIPT" --bundle "$BUNDLE" --host "$HOST:27042"
```

`ModuleNotFoundError: No module named 'frida'`는 `python3`를 Homebrew 경로로 실행했을 때 납니다. `/usr/bin/python3`나 `fridapy`를 씁니다. `nc`가 안 열리면 서버가 죽었거나 주소가 틀린 것입니다.
