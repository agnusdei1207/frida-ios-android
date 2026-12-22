# attach

이미 실행 중인 앱에 붙는 방식입니다. 앱을 다시 띄우지 않고 현재 화면이나 동작 시점에 개입할 때 씁니다. 초기 부팅과 첫 요청은 이미 지나갔으므로, 시작 시점부터 봐야 하면 [spawn](../spawn/spawn.md)을 씁니다.

## 파일
- `attach/attach.js` — 대상 프로세스에 로드되면 PID만 보내는 최소 스크립트입니다. 후킹은 이 파일 뒤에 붙입니다.
- `JSInjector_attach.py` — attach용 공통 러너입니다. JS 파일을 읽어 대상 프로세스에 로드하고, 로드 후 입력 대기로 세션을 유지합니다. spawn에는 쓰지 않고 CLI로 실행합니다.

## 사용

DIVA를 실행한 뒤 PID를 확인합니다.

```bash
# PID 확인
frida-ps -D ce10171ad14cbc1501 -ai
# 또는
adb -s ce10171ad14cbc1501 shell 'su -c "pidof jakhar.aseem.diva"'
```

앱을 다시 실행하면 PID가 바뀝니다.

basics 폴더에서 attach 러너를 실행합니다.

```bash
cd ~/workspace/frida-ios-android/Android/basics
/usr/bin/python3 JSInjector_attach.py --script attach/attach.js --pid <PID> --device ce10171ad14cbc1501
```

`Attach Complete`가 나오면 주입 성공입니다. 붙어 있는 동안 세션이 유지되고, Ctrl-D로 종료합니다.

`--script` 경로는 현재 작업 폴더 기준입니다. basics에서 실행하면 `attach/attach.js`로 읽힙니다. 절대 경로를 써도 됩니다.

## 확인과 문제
- `Attach Complete`는 주입 경로가 살아 있는지 확인하는 최소 확인입니다. 이후 후킹을 추가하면 여기서 확장합니다.
- `need Gadget to attach on jailed Android` 또는 `frida.ServerNotRunningError: unable to connect to remote frida-server: closed`가 나오면 기기에서 frida-server가 떠 있지 않거나 엉뚱한 USB 기기를 잡은 것입니다. 서버 확인은 아래 명령으로 합니다.

```bash
adb -s ce10171ad14cbc1501 shell 'su -c "ps -A -o pid,comm | grep frida"'
```

서버가 없으면 [basics](../README.md)의 서버 단계로 돌아갑니다. 기기가 여러 개면 `--device`로 S7 시리얼을 넘깁니다.

- `unable to detect RSD port`가 나오면 USB에 아이폰이 같이 연결돼 러너가 아이폰을 먼저 잡은 것입니다. 아이폰을 분리하거나 `--device`로 Android 시리얼을 넘깁니다.
- `ModuleNotFoundError: No module named 'frida'`가 나오면 러너가 다른 Python을 보고 있습니다. 확인은 아래 명령으로 합니다.

```bash
/usr/bin/python3 -c "import frida; print(frida.__version__)"
```

- 클라이언트와 기기 서버 버전이 다르면 스크립트 로드에서 실패할 수 있습니다. 둘 다 17.5.2로 맞춥니다. 17.6.0 이상은 삼성 Android 9에서 서버 세그폴트 회귀가 있어 올리지 않습니다(`frida/frida#3715`).