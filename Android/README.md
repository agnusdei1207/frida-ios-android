# Android

안드로이드 앱을 Frida로 후킹하는 문서입니다. DIVA를 예시로 씁니다. attach는 이미 실행 중인 앱에, spawn은 앱을 새로 띄워 시작 시점부터 개입합니다. 두 방식의 파일과 사용법은 basics 아래 각 폴더에 있습니다.

## 문서
- [basics](basics/README.md) — frida-server 올리고 USB 연결을 확인하는 공통 절차
- [attach](basics/attach/attach.md) — 실행 중인 앱에 붙이기
- [spawn](basics/spawn/spawn.md) — 앱을 스폰해서 시작 시점부터 개입하기
- [frida](frida.md) — 설치, 버전, 기기 서버 명령

## 환경
실행 환경은 루트 [README](../README.md)의 실행 환경 항목을 따릅니다. Android는 frida 17.5.2로 고정하고 CLI와 `/usr/bin/python3` 바인딩을 같은 버전으로 맞춥니다. 17.6.0 이상은 삼성 Android 9에서 frida-server가 세그폴트로 죽는 회귀가 있어 올리지 않습니다(`frida/frida#3715`). 기기 서버 명령은 [frida](frida.md)에 있습니다.

## 준비물
- USB 디버깅을 켜고 USB로 연결한 안드로이드 기기
- 전역 frida 17.5.2와 frida-tools 14.5.2. `frida-ps`도 17.5.2 CLI를 씁니다.
- 기기에서 동작하는 frida-server. `frida-ps`로 DIVA가 보이면 USB 경로는 살아 있다는 뜻입니다.
- `basics/JSInjector_attach.py`, `basics/attach/attach.js`, `basics/spawn/spawn.js`

## 방식 선택
- attach: 앱이 이미 실행 중이고 특정 화면이나 동작 시점에 개입할 때 씁니다. 앱 상태를 유지하지만 초기 부팅과 첫 요청은 놓칩니다.
- spawn: 부팅 루틴, 초기 초기화, 첫 요청처럼 시작 시점을 잡거나 같은 조건으로 반복 관측할 때 씁니다. 앱이 새로 뜨므로 로그인 등 상태는 초기화되고, 실행 중인 앱은 먼저 종료해야 합니다.

## 실행
### attach

DIVA를 실행한 뒤 PID를 확인합니다.

```bash
frida-ps -D ce10171ad14cbc1501 -ai
# 또는
adb -s ce10171ad14cbc1501 shell 'su -c "pidof jakhar.aseem.diva"'
```

basics 폴더에서 attach 러너를 실행합니다.

```bash
cd ~/workspace/frida-ios-android/Android/basics
/usr/bin/python3 JSInjector_attach.py --script attach/attach.js --pid <PID> --device ce10171ad14cbc1501
```

`Attach Complete`가 나오면 성공입니다. 붙어 있는 동안 유지되고, Ctrl-D로 종료합니다.

### spawn

실행 중인 앱을 종료합니다.

```bash
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
```

basics 폴더에서 스폰합니다.

```bash
cd ~/workspace/frida-ios-android/Android/basics
frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l spawn/spawn.js
```

`spawned pid=<PID>`가 나오면 스폰된 프로세스에 스크립트가 로드된 것입니다.

각 방식의 세부 절차와 연결 문제는 [attach](basics/attach/attach.md), [spawn](basics/spawn/spawn.md), [frida](frida.md)에 나눠 있습니다.

## 분석 포인트
- attach는 초기 부팅 루틴을 놓치므로 특정 화면이나 상태 직후 개입에 적합합니다. spawn은 시작 시점을 잡지만 앱 상태를 새로 시작합니다.
- `Attach Complete`와 `spawned pid=...`는 주입 경로가 살아 있는지 확인하는 최소 확인이고, 이후 후킹으로 확장합니다.
- PID는 앱을 다시 실행할 때마다 바뀌므로 매 실행마다 다시 확인합니다.

## 다음 단계
- `attach/attach.js`와 `spawn/spawn.js`에 후킹을 추가합니다. 같은 후킹을 두 방식에서 비교하려면 스크립트를 복붙해 시작 시점 차이를 봅니다.
- 본인 기기에서 실습 목적으로만 사용합니다.