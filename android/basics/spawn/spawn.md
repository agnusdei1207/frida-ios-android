# spawn

Frida가 앱을 새로 실행하고, 앱 초기화 이전이나 시작 직후에 스크립트를 로드하는 방식입니다. 부팅 루틴, 초기 생성자, 첫 네트워크 요청처럼 attach로 놓치는 시점을 잡거나 같은 조건으로 앱을 다시 띄워 반복 관측할 때 씁니다. 앱 프로세스는 새로 뜨므로 메모리 상태는 초기화되지만, 앱 데이터나 로그인 상태는 보존될 수 있습니다. 이미 실행 중인 앱이 있으면 먼저 종료합니다. 특정 상태만 보면 [attach](../attach/attach.md)가 맞습니다.

## 파일
- `spawn/spawn.js` — 스폰된 프로세스에 로드되면 PID만 보내는 최소 스크립트입니다.
- 스폰은 공통 러너를 쓰지 않고 frida CLI의 `-f`(`--file`)를 씁니다. `JSInjector_attach.py`는 PID 기반 attach 전용입니다.

## 사용

실행 중인 앱을 종료합니다. `am`은 Activity Manager(액티비티 관리자) 명령이고, `force-stop`은 앱 프로세스를 강제 종료하는 옵션입니다. 앱 삭제나 데이터 삭제는 아닙니다.

```bash
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
```

`-s`는 기기 시리얼 지정이고, 시리얼은 기기마다 다르니 `adb devices` 값으로 바꿉니다.

basics 폴더에서 스폰합니다. `-D`(`--device`)는 기기 ID, `-f`(`--file`)는 spawn, `-l`(`--load`)은 스크립트 로드입니다.

```bash
cd ~/workspace/frida-ios-android/android/basics
frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l spawn/spawn.js
```

`spawned pid=<PID>`가 나오면 스크립트가 스폰된 프로세스에 로드된 것입니다. CLI는 앱을 이어서 실행합니다. 시작 직후 멈춰 두려면 `--pause`를 붙입니다(스폰 후 메인 스레드를 멈춘 채 둠).

그 PID에 다른 스크립트를 더 붙이려면 attach로 실행합니다.

```bash
cd ~/workspace/frida-ios-android/android/basics
/usr/bin/python3 JSInjector_attach.py --script attach/attach.js --pid <PID> --device ce10171ad14cbc1501
```

이미 스폰 시점에 로드된 세션과는 별개입니다. `-l` 경로는 현재 작업 폴더 기준입니다.

## 확인과 문제
- `spawned pid=...`가 안 보이면 앱 종료와 패키지명을 확인합니다. 앱이 이미 실행 중이면 스폰이 실패할 수 있으니 force-stop 후 다시 시도합니다.
- `unable to connect to remote frida-server` 또는 `need Gadget to attach on jailed android`가 나오면 frida-server 상태를 확인합니다. 전자는 서버가 안 떠 있는 경우, 후자는 root로 떠 있지 않은(jailed) 경우일 수 있습니다. `adb shell 'su -c "ps -A -o pid,comm | grep frida"'`로 확인하고, 없으면 README의 서버 단계로 돌아가 root로 다시 띄웁니다.
- attach에서 패키지명을 주면 `unable to find process`가 날 수 있습니다. `frida-ps -Uai`로 PID를 확인하고 PID로 붙이는 것이 확실합니다.
- 스폰 직후 앱이 죽거나 훅이 적용되지 않으면 최소 스크립트로 먼저 로드되는지 확인하고, 후킹 대상을 앱 버전에 맞게 고칩니다. 초기 실행 시점에 없는 심볼을 훅하면 앱이 죽을 수 있습니다.
- 클라이언트와 기기 서버 버전은 attach와 같이 17.5.2로 맞춥니다. 17.6.0 이상은 삼성 android 9에서 서버 세그폴트 회귀가 있어 올리지 않습니다(`frida/frida#3715`).
