# Android

안드로이드 앱을 Frida로 attach해서 외부 JavaScript를 주입하는 문서입니다. DIVA(Damn Insecure and Vulnerable App)를 예시로 씁니다. iOS basics와 같은 구조입니다.

탈옥 후 frida-server를 올리고 확인하는 절차는 [basics](basics/README.md)에 정리했습니다. S8 루팅 절차는 [rooting](rooting/s8/s8.md), 현재 S7 진행은 [rooting](rooting/s7/s7-g930s.md)에 있습니다.

실행 환경은 루트 [README](../README.md)의 실행 환경 항목입니다. basics 폴더에서 `/usr/bin/python3`로 스크립트를 실행합니다. Android는 frida 17.5.2로 고정합니다. 17.6.0 이상은 삼성 Android 9에서 frida-server가 세그폴트로 죽는 회귀가 있습니다(`frida/frida#3715`). 버전 고정과 기기 서버 명령은 [frida](frida.md)에 복붙용으로 정리했습니다.

## 준비물

- USB 디버깅을 켜고 USB로 연결한 안드로이드 기기
- `pip install --user`로 설치한 전역 frida 17.5.2와 frida-tools 14.5.2. `frida-ps -Uai`는 17.5.2 CLI를 씁니다.
- 기기에서 동작하는 frida-server 환경. `frida-ps -Uai`에 DIVA 프로세스가 보이면 연결 경로가 정상이라는 뜻입니다.
- `Android/basics` 폴더의 `JSInjector_attach.py`, `attach.js`

## 동작 원리

실행 중인 DIVA 프로세스의 PID를 찾아 Frida로 Attach한 뒤 외부 JavaScript 파일(attach.js)을 주입해 실행합니다. 연결과 주입이 정상이면 콘솔에 Attach Complete가 출력됩니다.

## Python 스크립트 구조

- 메시지 핸들러: 스크립트와 호스트 간 통신을 처리하는 부분을 상단에 둡니다.
- 스크립트 로더: 현재 경로에서 전달받은 JavaScript 파일(attach.js)을 문자열로 읽어 로드합니다. 스크립트를 수정해 교체할 때 Python 코드를 건드리지 않습니다.
- 세션 생성과 주입: 받은 pid를 정수로 변환해 attach 함수에 넘겨 대상 프로세스 세션을 열고, 읽어온 스크립트 문자열을 create_script와 load로 실행합니다.
- 후속 작업: 로드한 스크립트 객체 뒤에 함수 후킹 등 추가 로직을 이어 붙일 수 있게 둡니다.

## 실행 흐름

1. 단말기에서 DIVA 앱을 실행합니다.
2. DIVA 패키지의 PID를 확인합니다. USB 기기가 하나면 `frida-ps -Uai`로 되고, 여러 개면 S7 시리얼을 지정함: `frida-ps -D ce10171ad14cbc1501 -ai`. 예: `jakhar.aseem.diva`의 PID. 앱을 다시 실행하면 PID가 바뀝니다.
3. 스크립트 폴더로 이동합니다. 예: `cd ~/workspace/frida-ios-android/Android/basics`
4. `/usr/bin/python3`로 스크립트와 PID를 넘겨 실행합니다. S7 시리얼을 지정함. 예: `/usr/bin/python3 JSInjector_attach.py --script attach.js --pid 18554 --device ce10171ad14cbc1501`
5. 터미널에 `Attach Complete`가 출력되면 코드 주입 성공입니다. 붙어 있는 동안에는 Ctrl-D로 종료합니다.

`--script` 경로는 현재 작업 폴더인 basics 기준으로 읽습니다.

## 확인과 문제 해결

- `ModuleNotFoundError: No module named 'frida'`가 나오면 러너가 다른 Python을 보고 있는 것입니다. `/usr/bin/python3`는 3.9.6이고 frida 17.5.2가 있음. 확인: `/usr/bin/python3 -c "import frida; print(frida.__version__)"`. PATH의 `python3`가 3.14 등이면 이 오류가 남.
- `need Gadget to attach on jailed Android`가 나오면 기기에서 frida-server가 떠 있지 않은 것입니다. `frida-ps -Uai`로 앱 목록이 보여도 attach에는 서버가 필요합니다. [basics](basics/README.md)의 서버 실행 단계를 다시 확인합니다.
- 기기에서 `ps`만 치면 toybox가 일부 프로세스만 보여줍니다. 서버 확인은 `ps -A`로 합니다. 예: `adb shell 'su -c "ps -A -o pid,comm | grep frida"'`
- `frida-ps -Uai`가 여러 USB 기기 때문에 엉뚱한 기기를 잡거나 실패하면 `frida-ps -D ce10171ad14cbc1501 -ai`처럼 시리얼을 지정함. `-D`가 기기 ID, `-U`가 USB만 뜻함.
- attach에서 `frida.ServerNotRunningError: unable to connect to remote frida-server: closed`가 나오면 `--device` 없이 기본 USB 기기를 잡았을 수 있음. S7에는 다른 Android 기기도 연결되어 있으므로 `frida-ps -D ce10171ad14cbc1501 -ai`로 PID를 확인하고 `/usr/bin/python3 JSInjector_attach.py --script attach.js --pid <PID> --device ce10171ad14cbc1501`로 실행.
- `unable to detect RSD port`가 나오면 USB에 아이폰이 같이 연결돼 Python 러너가 아이폰을 먼저 잡은 것입니다. 아이폰을 분리하거나 `/usr/bin/python3` 러너에 `--device`로 Android 시리얼을 넘깁니다. 예: `/usr/bin/python3 JSInjector_attach.py --script attach.js --pid 18554 --device ce10171a79d3101204`
- 출력이 안 나오면 순서대로 확인합니다. DIVA가 실행 중인지, PID가 맞는지(앱을 다시 실행하면 PID가 바뀝니다), 기기와 USB가 인식되는지, frida 서버 바이너리와 클라이언트가 둘 다 17.5.2인지, attach.js 로드 경로에 오류가 없는지 봅니다.
- `frida-ps -Uai`가 프로세스를 못 보여주면 Python 러너 이전에 연결 문제입니다. 기기 승인과 `adb devices`, 기기에서 떠 있는 frida-server를 확인합니다.

## 분석 포인트

- Attach는 앱 초기 부팅 루틴을 놓칠 수 있습니다. 특정 화면이나 상태에 도달한 직후 개입해 동적 분석할 때 적합합니다.
- Attach Complete는 주입 경로가 살아 있는지 확인하는 헬스체크이고, 이후 함수 후킹으로 확장됩니다.

## 다음 단계

- attach.js에 후킹을 추가합니다. PID는 앱을 재실행할 때마다 바뀌므로 매 실행마다 다시 확인합니다.
- 본인 기기에서 실습 목적으로만 사용합니다.
