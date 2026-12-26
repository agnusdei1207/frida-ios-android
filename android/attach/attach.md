# attach

이미 실행 중인 앱에 붙는 방식입니다. 앱을 다시 띄우지 않고 현재 화면이나 동작 시점에 개입할 때 씁니다. 초기 부팅과 첫 요청은 이미 지나갔으므로 시작 시점부터 봐야 하면 [spawn](../spawn/spawn.md)을 씁니다.

## 파일

- `attach/attach.js` — 대상 프로세스에 로드되면 PID만 보내는 최소 스크립트입니다. 후킹은 이 파일 뒤에 붙입니다.
- `attach/JSInjector_attach.py` — 선택 사항인 Python attach 래퍼입니다. JS 파일을 읽어 PID에 로드하고 입력 대기로 세션을 유지합니다. 기본 문서는 `frida` CLI를 씁니다.

## 사용

DIVA를 실행한 뒤 PID를 확인합니다.

```bash
# PID 확인
frida-ps -D ce10171ad14cbc1501 -ai
# 또는
adb -s ce10171ad14cbc1501 shell 'su -c "pidof jakhar.aseem.diva"'
```

앱을 다시 실행하면 PID가 바뀝니다.

android 폴더에서 attach 명령을 실행합니다. `-D`(`--device`)는 기기 ID, `-p`(`--pid`)는 PID, `-l`(`--load`)은 스크립트 로드입니다.

```bash
cd ~/workspace/frida-ios-android/android
frida -D ce10171ad14cbc1501 -p 30983 -l attach/attach.js
```

스크립트가 PID를 출력하면 주입 성공입니다. 붙어 있는 동안 세션이 유지되고, Ctrl-D로 종료합니다. `30983`은 예시 PID이고 실제 값은 `pidof`로 확인합니다. Python 러너를 쓸 때는 `--pid`가 필수이고 `/usr/bin/python3 attach/JSInjector_attach.py --script attach/attach.js --pid 30983 --device ce10171ad14cbc1501` 형태지만, 기본은 CLI입니다.

`-l` 경로는 현재 작업 폴더 기준입니다. android에서 실행하면 `attach/attach.js`로 읽힙니다. 절대 경로를 써도 됩니다.

## 확인과 문제

- `frida` CLI에서 스크립트 PID가 출력되면 주입 성공입니다. 러너를 쓸 때는 `Attach Complete`가 나옵니다. 이후 후킹을 추가하면 여기서 확장합니다.
- `need Gadget to attach on jailed android` 또는 `frida.ServerNotRunningError: unable to connect to remote frida-server: closed`가 나오면 기기에서 frida-server가 떠 있지 않거나 엉뚱한 USB 기기를 잡은 것입니다. 서버 확인은 아래 명령으로 합니다.

```bash
adb -s ce10171ad14cbc1501 shell 'su -c "ps -A -o pid,comm | grep frida"'
```

서버가 없으면 [frida-server](../frida-server.md)의 서버 단계로 돌아갑니다. 기기가 여러 개면 `-D`로 S7 시리얼을 넘깁니다.

- `unable to detect RSD port`가 나오면 USB에 아이폰이 같이 연결돼 CLI가 아이폰을 먼저 잡은 것입니다. 아이폰을 분리하거나 `-D`로 android 시리얼을 넘깁니다.
- `ModuleNotFoundError: No module named 'frida'`가 나오면 Python 래퍼를 쓰고 있을 때입니다. 기본 CLI는 Python을 거치지 않습니다. 확인은 아래 명령으로 합니다.

```bash
/usr/bin/python3 -c "import frida; print(frida.__version__)"
```

- 클라이언트와 기기 서버 버전이 다르면 스크립트 로드에서 실패할 수 있습니다. 둘 다 17.5.2로 맞춥니다. 17.6.0 이상은 삼성 android 9에서 서버 세그폴트 회귀가 있어 올리지 않습니다(`frida/frida#3715`).