# spawn

Frida가 앱을 새로 실행하고, 앱 초기화 이전이나 시작 직후에 스크립트를 로드하는 방식입니다. 부팅 루틴, 초기 생성자, 첫 네트워크 요청처럼 attach로는 놓치는 시점을 잡거나 같은 조건으로 앱을 다시 띄워 반복 관측할 때 씁니다. 대신 앱이 새로 뜨므로 로그인 등 상태는 초기화되고, 이미 실행 중인 앱이 있으면 먼저 종료해야 합니다. 이미 실행 중인 앱의 특정 상태만 보면 [attach](../attach/attach.md)가 맞습니다.

## 파일
- `spawn/spawn.js` — 스폰된 프로세스에 로드되면 PID만 보내는 최소 스크립트입니다.
- 스폰은 공통 러너를 쓰지 않고 frida CLI의 `-f`를 씁니다. `JSInjector_attach.py`는 PID 기반 attach 전용입니다.

## 사용

실행 중인 앱을 종료합니다.

```bash
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
```

basics 폴더에서 스폰합니다.

```bash
cd ~/workspace/frida-ios-android/Android/basics
frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l spawn/spawn.js
```

`spawned pid=<PID>`가 나오면 스크립트가 스폰된 프로세스에 로드된 것입니다. CLI는 기본적으로 앱을 이어서 실행합니다. 시작 직후 멈춰 두고 싶으면 `--pause`를 붙입니다.

그 PID에 다른 스크립트를 더 붙이려면 attach 방식으로 실행합니다.

```bash
cd ~/workspace/frida-ios-android/Android/basics
/usr/bin/python3 JSInjector_attach.py --script attach/attach.js --pid <PID> --device ce10171ad14cbc1501
```

이미 스폰 시점에 로드된 세션과는 별개입니다.

`-l` 경로는 현재 작업 폴더 기준입니다. basics에서 실행하면 `spawn/spawn.js`로 읽힙니다.

## 확인과 문제
- `spawned pid=...`가 안 보이면 앱 종료와 패키지명을 먼저 확인합니다. 앱이 이미 실행 중이면 스폰이 실패할 수 있으니 force-stop 후 다시 시도합니다.
- `unable to connect to remote frida-server`가 나오면 frida-server가 떠 있지 않은 것입니다. 서버 확인은 아래 명령으로 하고, 없으면 [basics](../README.md)의 서버 단계로 돌아갑니다.

```bash
adb -s ce10171ad14cbc1501 shell 'su -c "ps -A -o pid,comm | grep frida"'
```

- 스폰 직후 앱이 죽거나 훅이 적용되지 않으면, 최소 스크립트로 먼저 로드되는지 확인한 뒤 후킹 대상을 앱 버전에 맞게 고칩니다. 초기 실행 시점에 없는 심볼을 훅하면 앱이 죽을 수 있습니다.
- 클라이언트와 기기 서버 버전은 attach와 같이 17.5.2로 맞춥니다. 17.6.0 이상은 삼성 Android 9에서 서버 세그폴트 회귀가 있어 올리지 않습니다(`frida/frida#3715`).