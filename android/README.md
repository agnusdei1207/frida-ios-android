# android

안드로이드 앱을 Frida로 후킹하는 문서. DIVA를 예시로 씁니다. attach는 실행 중인 앱에, spawn은 앱을 새로 띄워 시작 시점부터 개입합니다.

## 문서

- [frida-server](frida-server.md) — frida-server/USB 공통 준비
- [attach](attach/attach.md) — 실행 중인 앱에 붙이기
- [spawn](spawn/spawn.md) — 앱을 스폰해서 시작 시점부터 개입하기
- [frida](frida.md) — CLI/REPL/환경
- [button-hooking](button-hooking/README.md) — `HardcodeActivity.access` 버튼 후킹
- [jni-hook](jni-hook/README.md) — `libdivajni.so` 로드 후 JNI export 지연 후킹
- [ssl-pinning](ssl-pinning/README.md) — SSL Pinning 우회 핵심 코드
- [brida](brida/README.md) — Burp Brida/Frida 설정
- [cutter](cutter/README.md) — Cutter 디스어셈블리 읽기
- [jadx](jadx/README.md) — APK 디컴파일과 jadx-gui 사용법
- [android-tool-guide](android-tool-guide.md) — JADX, Apktool, Smali, 서명, Ghidra/Cutter 정리
- [burp-suite](burp-suite/README.md) — 루트 기기에서 tcpdump 캡처/mitm relay/Burp Suite 연결
- [rooting](rooting/README.md) — 기기별 루팅 기록

## 환경

루트 [README](../README.md)의 실행 환경을 따릅니다. android는 frida 17.5.2로 고정하고, 17.6.0 이상은 삼성 android 9에서 frida-server 세그폴트 회귀가 있어 쓰지 않습니다(`frida/frida#3715`).

## 방식 선택

- attach: 이미 실행 중인 앱에 개입. 앱 상태를 유지하지만 초기 부팅/첫 요청은 놓칩니다.
- spawn: 시작 시점을 잡거나 반복 관측. 앱 프로세스가 새로 뜨며, 실행 중인 앱은 먼저 종료합니다.

## 다음 단계

- `spawn/spawn.js`의 관찰 항목에 후킹을 추가하거나, `button-hooking/`의 버튼 스크립트로 특정 메서드를 후킹합니다. 같은 후킹을 비교하려면 시작 시점 차이를 봅니다.
- 본인 기기에서 실습 목적으로만 사용합니다.
