# android basics

루팅된 기기에서 frida-server를 올리고 USB로 호스트가 붙는지 확인하는 공통 절차입니다. 앱 사용법은 [attach](attach/attach.md)와 [spawn](spawn/spawn.md)에 각각 있습니다. 이 폴더의 `attach/JSInjector_attach.py`와 `spawn/JSInjector_spawn.py`는 선택 사항인 Python 래퍼입니다. 기본 문서는 frida CLI를 씁니다.

실행 환경은 루트 [README](../README.md)의 실행 환경 항목을 따릅니다. android는 frida 17.5.2로 고정하고 CLI와 `/usr/bin/python3` 바인딩을 같은 버전으로 씁니다. 17.6.0 이상은 삼성 android 9에서 frida-server가 세그폴트로 죽는 회귀가 있어 올리지 않습니다(`frida/frida#3715`).

## 준비
- USB 디버깅을 켜고 USB로 연결한 기기. 기기 화면에서 승인을 눌러야 합니다.
- PC의 adb와 전역 frida 17.5.2/frida-tools 14.5.2. 기기 frida-server도 17.5.2로 맞춥니다.
- root 또는 탈옥으로 su를 쓸 수 있는 상태

## 서버 올리고 확인
버전과 파일명은 아래 변수로 둡니다. 같은 셸에 이어서 씁니다.

```bash
# 버전과 서버 파일명
VERSION=17.5.2
SERVER="frida-server-$VERSION-android-arm64"
```

기기를 확인합니다.

```bash
adb devices
```

unauthorized가 뜨면 기기 화면에서 USB 디버깅을 허용하고 다시 확인합니다.

adb 셸로 들어가 su를 실행합니다.

```bash
adb shell
```

`/data/local/tmp`로 이동합니다.

```bash
cd /data/local/tmp
```

서버 바이너리가 없으면 PC에서 밀어 넣고, 실행 권한을 주고 백그라운드로 띄웁니다. 이미 있으면 밀기는 건너뜁니다.

```bash
adb push "$SERVER" /data/local/tmp/
adb shell "su -c 'cd /data/local/tmp && chmod 755 ./$SERVER && nohup ./$SERVER &'"
```

호스트에서 프로세스를 확인합니다. USB 기기가 하나면 첫 명령, 여러 개면 시리얼을 지정한 둘째 명령을 씁니다. 목록에 앱이 보여도 서버가 떠 있다는 증거는 아닙니다.

```bash
frida-ps -Uai
frida-ps -D ce10171ad14cbc1501 -ai
```

기기에서 서버 프로세스를 확인합니다.

```bash
adb shell 'su -c "ps -A -o pid,comm | grep frida"'
```

출력이 없으면 서버가 죽은 것이므로 위 실행 명령으로 돌아가 다시 띄웁니다.

`/data/local/tmp`는 쓰기나 실행이 수월한 경로라 서버 위치로 씁니다. adb 셸을 닫으면 서버가 죽을 수 있어서 계속 써야 하면 nohup으로 띄웁니다. 재부팅하면 서버를 다시 띄워야 하고, 자동 시작은 별도 설정이 필요합니다.

## 방식별 사용
- attach: 이미 실행 중인 앱에 붙습니다. [attach](attach/attach.md)를 봅니다. `frida` CLI로 `attach/attach.js`를 로드합니다. `attach/JSInjector_attach.py`는 선택 래퍼입니다.
- spawn: 앱을 새로 띄워 시작 시점부터 개입합니다. [spawn](spawn/spawn.md)를 봅니다. frida CLI의 `-f`를 씁니다. `spawn/JSInjector_spawn.py`는 선택 래퍼입니다.

두 방식 모두 위의 서버와 USB 조건이 같아야 합니다. 서버와 호스트 버전이 다르면 스크립트가 로드되지 않을 수 있습니다.

## 예시
- [button hooking](button-hooking/README.md) — jadx로 확인한 `HardcodeActivity.access` 후킹
- [JNI delayed hook](jni-hook/README.md) — DIVA 앱의 `libdivajni.so` 로드 후 네이티브 export 지연 후킹
- [SSL(Secure Sockets Layer) Pinning 우회](ssl-pinning/README.md) — Pin 고정, Frida Re-Pinning 핵심 코드, Code Patch 요약