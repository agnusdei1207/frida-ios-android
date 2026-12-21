# Android basics

루팅된 안드로이드 기기에서 frida-server를 올리고, 호스트에서 프로세스를 확인하는 흐름입니다. 이 상태에서 DIVA 같은 앱에는 `JSInjector_attach.py`로 attach합니다.

실행 환경은 루트 [README](../README.md)의 실행 환경 항목입니다. CLI는 전역 17.5.2의 `frida-ps`를 쓰고, Python 러너는 `/usr/bin/python3`로 실행합니다. Android는 frida 17.5.2로 고정합니다(`frida/frida#3715`). 전역 설치 방법은 `../frida.md`에 있습니다.

## 준비

- USB 디버깅을 켜고 USB로 연결한 기기. 기기 화면에서 USB 디버깅 승인을 눌러야 합니다.
- PC의 adb와 전역 설치된 frida 17.5.2/frida-tools 14.5.2. 기기 frida-server도 17.5.2로 맞춥니다.
- root 또는 탈옥으로 su를 쓸 수 있는 상태

## 실행

버전과 파일명은 아래 변수로 둡니다. 같은 셸에 이어서 씁니다.

```
VERSION=17.5.2
SERVER="frida-server-$VERSION-android-arm64"
```

1. adb devices로 기기를 확인합니다. unauthorized가 뜨면 기기 화면의 USB 디버깅 승인을 허용하고 다시 확인합니다. 예: `adb devices`
2. adb shell로 들어간 뒤 su를 실행합니다. 예: `adb shell`
3. 임시 폴더로 이동합니다. 예: `cd /data/local/tmp`
4. 기기에 frida-server 바이너리가 없으면 PC에서 밀어 넣습니다. 파일명은 `$SERVER`입니다. 이미 있으면 이 단계는 건너뜁니다.
5. 실행 권한을 주고 백그라운드로 띄웁니다. 예: `chmod 755 ./$SERVER` 다음에 `./$SERVER &`
6. 호스트에서 프로세스를 확인합니다. USB 기기가 하나면 `frida-ps -Uai`, 여러 개면 S7 시리얼을 지정함: `frida-ps -D ce10171ad14cbc1501 -ai`. DIVA가 보이면 기기와 USB 경로가 살아 있다는 뜻입니다. 다만 이 목록만으로 frida-server가 떠 있는지 확인되지는 않습니다.
7. 기기에서 frida-server가 실제로 떠 있는지 확인합니다. 예: `adb shell 'su -c "ps -A | grep frida"'`. `ps`만 치면 toybox가 일부만 보여주므로 `ps -A`를 씁니다. 출력이 없으면 서버가 죽어 있는 것이므로 5단계로 돌아가 다시 띄웁니다.
8. basics 폴더에서 `/usr/bin/python3`로 attach합니다. 예: `cd ~/workspace/frida-ios-android/Android/basics` 다음에 `/usr/bin/python3 JSInjector_attach.py --script attach.js --pid 18554 --device ce10171ad14cbc1501`

`ModuleNotFoundError: No module named 'frida'`가 나면 러너가 다른 Python을 보고 있는 것임. `/usr/bin/python3`는 3.9.6이고 frida 17.5.2가 있음. 확인: `/usr/bin/python3 -c "import frida; print(frida.__version__)"`. PATH의 `python3`가 3.14 등이면 이 오류가 남.

## 확인과 주의

- frida-ps -Uai가 계속 Waiting for USB device to appear로 멈추면 서버나 연결 문제입니다. 기기 승인, adb devices, 기기에서 서버가 떠 있는지 순서대로 봅니다.
- attach에서 `need Gadget to attach on jailed Android`가 나오면 frida-server가 실행 중이 아니라는 뜻입니다. frida-ps -Uai로 앱 목록이 보여도 서버가 없으면 attach는 되지 않습니다. 기기에서 `ps -A | grep frida`로 확인하고 서버를 다시 띄웁니다.
- attach에서 `frida.ServerNotRunningError: unable to connect to remote frida-server: closed`가 나오면 `--device` 없이 기본 USB 기기를 잡았을 수 있음. S7에는 다른 Android 기기도 연결되어 있으므로 `frida-ps -D ce10171ad14cbc1501 -ai`로 PID를 확인하고 `/usr/bin/python3 JSInjector_attach.py --script attach.js --pid <PID> --device ce10171ad14cbc1501`로 실행.
- 서버와 호스트의 frida 버전이 다르면 붙어도 스크립트 로드에서 실패할 수 있습니다. 클라이언트와 기기 바이너리를 둘 다 17.5.2로 맞춥니다.
- `unable to detect RSD port`가 나오면 USB에 아이폰이 같이 연결돼 Python 러너가 아이폰을 먼저 잡은 것입니다. 아이폰을 분리하거나 `/usr/bin/python3` 러너에 `--device`로 Android 시리얼을 넘깁니다. 예: `/usr/bin/python3 JSInjector_attach.py --script attach.js --pid 18554 --device ce10171ad14cbc1501`
- /data/local/tmp는 다른 경로보다 쓰기나 실행이 수월해서 서버 실행 위치로 씁니다. adb 셸을 닫으면 서버가 죽을 수 있어서 계속 써야 하면 nohup으로 띄웁니다.
- 재부팅하면 서버는 다시 띄워야 합니다. 자동 시작은 별도 설정이 필요합니다.
