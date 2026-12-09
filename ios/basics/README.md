# iOS basics

Frida로 요청이 만들어지는 곳을 보고, Burp에서 요청·응답을 읽고 수정합니다. 맥이 Wi-Fi를 만들고 아이폰을 그 Wi-Fi에 붙인 구조입니다.

현재 상태: 셋팅, CA 신뢰, pinning 우회, Frida attach/spawn, Burp 복호화까지 확인됨. `youtubei.googleapis.com` 응답이 protobuf로 보입니다.

## 1. 셋팅

```
LTE 라우터 ──USB(feth0)──> 맥 (인터넷 상류)
맥 ──인터넷 공유(Wi-Fi, bridge100: 192.168.2.1)──> 아이폰(192.168.2.3)
                                                  └ SSH 22 / Burp 프록시 8080 / frida-server 27042
```

맥: 시스템 설정 → 일반 → 공유 → 인터넷 공유. 연결 공유 대상은 LTE/USB 모뎀, 다음 컴퓨터는 Wi-Fi. 아이폰을 그 Wi-Fi에 연결합니다.

`192.168.2.1`은 맥 자신이라 SSH 대상이 아닙니다. 프록시 주소로만 씁니다. `192.168.42.152`는 LTE 상류 쪽이라 프록시로 쓰면 안 됩니다. iOS 프록시는 Wi-Fi별 설정이라 셀룰러 트래픽에는 안 먹습니다.

확인 (맥에서):

```zsh
ifconfig bridge100 | grep inet
ping -c 2 192.168.2.3
nc -z -G 2 192.168.2.3 27042
ssh root@192.168.2.3
lsof -nP -iTCP:8080 -sTCP:LISTEN
curl -s -o /dev/null -w '%{http_code}\n' http://192.168.2.1:8080/cert
```

frida-server는 Cydia/Sileo에서 `https://build.frida.re` 소스의 `Frida` 패키지로 설치합니다. Frida 17.x는 iOS 서버 바이너리를 GitHub 릴리스에 안 올립니다. 기본 바인딩은 로컬이라 `-H`로 못 붙습니다. 아이폰 SSH에서 전 주소로 다시 띄웁니다.

```zsh
killall frida-server
/var/jb/usr/sbin/frida-server -l 0.0.0.0:27042 &
```

아이폰에는 netstat이 없어 `ps aux | grep frida-server`로 프로세스만 확인합니다. 맥에서 `nc -z -G 2 192.168.2.3 27042`가 open이면 정상입니다.

`frida-ls-devices`는 USB/로컬 기기만 보여 네트워크 아이폰은 안 나옵니다. `-U`는 USB 전용이라 쓰지 않습니다. 네트워크는 `-H <주소>`입니다.

```zsh
frida-ps -H 192.168.2.3 -ai | grep youtube
```

PID는 앱 재실행마다 바뀌므로 매번 다시 확인합니다.

## 2. CA 피닝

Burp: Proxy settings → `0.0.0.0:8080`, Running. Intercept off, HTTP history / Logger++로 봅니다.

아이폰 프록시: 맥이 만든 Wi-Fi의 ⓘ → HTTP PROXY Manual → Server `192.168.2.1`, Port `8080`. 저장 후 Wi-Fi를 한 번 껐다 켭니다.

CA 설치: Safari에서 `http://192.168.2.1:8080/cert`. `http://burp`는 안 뜰 수 있으니 IP를 직접 씁니다. 프로필 설치 → 설정 → 일반 → VPN 및 장치 관리 → 프로필 설치. 그다음 설정 → 일반 → 정보 → 인증서 신뢰 설정에서 Burp CA를 전체 신뢰로 켭니다. 이 스위치가 꺼져 있으면 복호화가 안 됩니다. iOS 10.3부터 기본 꺼짐입니다.

안 되면 Burp에서 `.der`을 저장해 AirDrop/메일로 아이폰에 보내고, 파일 탭 → 프로필 설치 → 전체 신뢰로 갑니다.

pinning: 구글 앱은 인증서 고정이 있어 CA만 설치하면 요청이 안 보일 수 있습니다.

```zsh
objection -g com.google.ios.youtube explore --startup-command "ios sslpinning disable"
```

대안은 `frida-multiple-unpinning`을 `--script`로 실행하거나 탈옥 트윅 `SSLKillSwitch2`입니다.

확인: HTTP history에 `youtubei.googleapis.com`이 찍히면 성공입니다. 복호화된 요청·응답이 보인다는 건 피닝이 안 먹는 상태라는 뜻입니다. 피닝이 살아있으면 앱이 인증서를 거부해 Burp에 요청이 안 보입니다.

## 3. Frida 진단

두 러너 모두 objc/swift 브리지를 스크립트 앞에 붙여 `create_script`하고, 로드 뒤 `sys.stdin.read()`로 대기합니다. `--host`로 frida-server 주소를 받고 `add_remote_device()`로 네트워크 기기에 붙습니다.

스폰: Frida가 앱을 직접 재실행합니다. 시작 코드, 초기화, 첫 네트워크 요청부터 훅이 붙습니다. 대신 로그인 세션 같은 상태는 초기화됩니다.

```bash
cd ~/workspace/frida-ios-android/ios/basics
"$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python" iOS_JSInjector_spawn.py --script diagnose_all.js --bundle com.google.ios.youtube --host 192.168.2.3:27042
```

순서는 spawn → attach → load → resume입니다. `resume`을 빼면 앱이 정지 상태로 켜지지 않습니다. CLI로 하면 `frida -H 192.168.2.3:27042 -f com.google.ios.youtube -l diagnose_all.js --no-pause`입니다. `--no-pause`를 안 붙이면 시작 직후 멈춥니다.

어태치: 이미 실행 중인 앱에 붙습니다. PID는 앱 재실행마다 바뀌므로 매번 다시 확인합니다.

```bash
cd ~/workspace/frida-ios-android/ios/basics
HOST=192.168.2.3
PID="689"
"$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python" iOS_JSInjector_attach.py --script diagnose_all.js --pid "$PID" --host "$HOST:27042"
```

종료는 Ctrl-D, 강제 종료는 Ctrl-C입니다.

[diagnose_all.js](diagnose_all.js)는 WKWebView + JS↔native 브릿지 + `NSURLSession`을 한 번에 훅하고 `send()`로 로그만 보냅니다. 요청을 고치지 않으므로 `--script`를 바꿔 여러 번 실행할 필요가 없습니다.

로그 접두 해석:

- `pid=` / `main=` / `ObjC=` — 리콘 결과. Swift/WebKit/CAPBridge 존재 여부.
- `hooked ...` — 훅 성공.
- `missing class/method ...` — 훅 실패. 앱 버전과 셀렉터가 다름 → 스크립트 수정.
- `WebView.loadRequest` / `evalJS` — WebView가 어디로 나가는지, 실행되는 JS.
- `Bridge.add` / `Bridge.msg...` — JS↔native 메시지.
- `URLSession` — 네이티브 HTTP. Burp에 안 잡히는 요청도 여기서 확인.

전체 클래스 스캔은 앱 crash를 유발할 수 있어, 브릿지는 알려진 클래스(CAPBridge, CDVViewController)만 훅합니다.

개별 스크립트는 [detect.js](detect.js), [attach.js](attach.js), [hook_swift.js](hook_swift.js), [hook_webview.js](hook_webview.js)이고 `--script <파일명>`으로 실행합니다.

## 4. Burp 캡처와 디코드

Frida에서 찾은 URL/파라미터를 Burp에서 확인하고 Repeater로 수정·재전송합니다.

QUIC/UDP 트래픽은 Burp TCP 프록시에 안 잡힐 수 있어 Frida 로그로 보완합니다.

protobuf 응답이 깨져 보이는 건 TLS 복호화 실패가 아니라 바이너리 인코딩 때문입니다. `%3D%3D`는 URL 인코딩된 `==`이고 앞은 base64입니다. Burp에서 우클릭 → Send to Decoder → URL-decode → Base64-decode → Hex로 봅니다. 또는 파일로 저장한 뒤:

```zsh
protoc --decode_raw < payload.bin
```

`1: "ko"`, `2: "KR"`, `12: "Apple"`, `13: "iPhone8,4"`처럼 필드 번호와 값이 나옵니다. YouTube가 보내는 건 언어·국가·기기 모델·iOS 버전·UUID·시간대 같은 기기 메타데이터입니다.

본인 기기·계정에서 분석 목적으로만 사용합니다.
