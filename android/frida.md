# android Frida 명령

이 문서는 android 기기의 Frida 환경/CLI와 REPL 최소 명령이다. 설치, 서버 업로드, PATH 설정은 루트 README의 "실행 환경"과 "서버 올리고 확인"을 따른다. attach/spawn 실행 흐름은 [frida-server](frida-server.md), 상세는 [attach](attach/attach.md), [spawn](spawn/spawn.md)에 있다. 클라이언트와 기기 서버는 17.5.2로 맞춘다. 17.6.0 이상은 삼성 android 9에서 frida-server 세그폴트 회귀가 있어 쓰지 않는다(`frida/frida#3715`).

## 사전 확인

```bash
adb devices -l
frida-ps -D ce10171ad14cbc1501 -ai
adb shell 'su -c "ps -A -o pid,comm | grep frida"'
```

첫 명령은 기기/시리얼, 둘째는 대상 PID, 셋째는 root 서버 프로세스 확인이다. 서버 프로세스가 없으면 [frida-server](frida-server.md)의 서버 단계로 돌아간다.

## REPL

스크립트 로드 후 `[device::process ]->` 프롬프트가 뜨면 그 프로세스에 붙은 JS REPL이다. `%`로 시작하는 것은 Frida 명령이고, `%` 없이 입력한 것은 대상 프로세스의 JS로 해석된다.

자주 쓰는 것:

- `%help`: 명령 목록.
- `%resume`: 스폰 직후 멈춰 있는 프로세스를 재개.
- `%load <file>`: 현재 REPL에 스크립트를 추가로 로드.
- `%reload`: 현재 스크립트를 다시 실행.
- `%unload`: 현재 스크립트 언로드.
- `%exec <file>`: 현재 컨텍스트에서 파일 실행.
- `%autoperform on|off`: android에서 JS를 `Java.performNow()`로 감싼다.
- `%autoreload on|off`: 스크립트 파일 자동 리로드.
- `%time <expression>`: 실행 시간 측정.

JS 쪽은 `Process.id`, `send()`, `console.log()` 같은 일반 Frida JS를 쓴다. `object`처럼 정의되지 않은 이름은 ReferenceError가 나고, `DataView` 같은 JS 내장 생성자는 함수로 보인다. `help`는 Frida 명령이고, `reload`만 쓰면 JS로 해석된다.

REPL을 끝내려면 Ctrl-D다. 종료해도 대상 앱은 계속 실행된다.

## 방식별 실행

- attach: 이미 실행 중인 앱에 붙는다. [attach](attach/attach.md)를 본다. 대상은 PID나 프로세스 이름이다.
- spawn: 앱을 새로 시작한다. [spawn](spawn/spawn.md)를 본다. 실행 전 force-stop이 필요할 수 있다.

## 최소 문제 해결

- `unable to connect to remote frida-server` 또는 `need Gadget to attach on jailed android`가 나오면 frida-server 상태를 확인한다. 전자는 서버가 안 떠 있는 경우, 후자는 root로 떠 있지 않은(jailed) 경우일 수 있다. 위의 `ps` 확인 후 [frida-server](frida-server.md)의 서버 단계로 돌아가 root로 다시 띄웁니다. `frida-ps`가 되어도 spawn만 막힐 수 있다.
- `unable to find process with name '<package>'`: attach 대상이 패키지명으로 해석된 경우다. PID나 프로세스 이름을 쓴다.
- `No such file or directory ... script.js`: 파일명/경로 문제다. 현재 작업 폴더에서 정확한 파일명을 확인한다.
- `ModuleNotFoundError: No module named 'frida'`: Python 래퍼를 쓸 때 그 인터프리터에 Frida가 없는 경우다. 기본 CLI는 Python을 거치지 않습니다. 래퍼를 쓸 때는 `/usr/bin/python3`(3.9.6)를 쓰고, 다른 인터프리터를 쓸 때는 그쪽에 frida 17.5.2가 있는지 확인합니다.
- `unable to detect RSD port`: USB에 아이폰이 같이 연결된 경우다. 분리하거나 `-D`로 시리얼을 넘긴다.
