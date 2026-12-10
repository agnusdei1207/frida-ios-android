# iOS basics

Frida로 요청이 어디서 만들어지는지 보고, Burp에서 요청과 응답을 읽고 고칩니다. 맥이 Wi-Fi를 만들고 아이폰을 그 Wi-Fi에 연결하는 구성입니다.

현재 설정, CA 신뢰, pinning 우회, Frida attach/spawn, Burp 복호화까지 확인했습니다. 대상 API 응답은 protobuf로 보입니다.

## 1. 설정

```
LTE 라우터 ──USB(feth0)──> 맥 (인터넷 상류)
맥 ──인터넷 공유(Wi-Fi, bridge100: 192.168.2.1)──> 아이폰(192.168.2.3)
                                                  └ SSH 22 / Burp 프록시 8080 / frida-server 27042
```

맥에서는 시스템 설정 → 일반 → 공유 → 인터넷 공유를 켭니다. 연결 공유 대상은 LTE/USB 모뎀, 다음 컴퓨터는 Wi-Fi로 두고, 아이폰을 그 Wi-Fi에 연결합니다.

`192.168.2.1`은 맥 자신의 주소라 SSH 대상이 아닙니다. 프록시 주소로만 씁니다. `192.168.42.152`는 LTE 상류 쪽 주소라 프록시로 쓰면 안 됩니다. iOS의 프록시 설정은 Wi-Fi마다 따로라서 셀룰러 트래픽에는 적용되지 않습니다.

확인 (맥에서):

```
ifconfig bridge100 | grep inet
ping -c 2 192.168.2.3
nc -z -G 2 192.168.2.3 27042
ssh root@192.168.2.3
lsof -nP -iTCP:8080 -sTCP:LISTEN
curl -s -o /dev/null -w '%{http_code}\n' http://192.168.2.1:8080/cert
```

frida-server는 Cydia/Sileo에서 `https://build.frida.re` 소스의 `Frida` 패키지로 설치합니다. Frida 17.x는 iOS 서버 바이너리를 GitHub 릴리스에 올리지 않습니다. 기본 바인딩이 로컬이라 `-H`로는 붙지 않습니다. 아이폰의 SSH 세션에서 0.0.0.0으로 다시 띄웁니다.

```
killall frida-server
/var/jb/usr/sbin/frida-server -l 0.0.0.0:27042 &
```

아이폰에는 netstat이 없어서 `ps aux | grep frida-server`로 프로세스만 확인합니다. 맥에서 `nc -z -G 2 192.168.2.3 27042`가 open이면 정상입니다.

`frida-ls-devices`에는 USB/로컬 기기만 나와서 네트워크로 붙인 아이폰은 보이지 않습니다. `-U`는 USB 전용이라 쓰지 않고, 네트워크는 `-H <주소>`로 지정합니다.

```
frida-ps -H 192.168.2.3 -ai
```

PID는 앱을 다시 실행할 때마다 바뀌므로 매번 확인합니다.

## 2. CA 피닝

Burp의 Proxy settings에서 `0.0.0.0:8080`을 Running으로 두고, Intercept는 끈 상태에서 HTTP history나 Logger++로 봅니다.

아이폰에서는 맥이 만든 Wi-Fi의 ⓘ → HTTP PROXY Manual → Server `192.168.2.1`, Port `8080`으로 설정합니다. 저장 후 Wi-Fi를 한 번 껐다 켭니다.

CA는 Safari에서 `http://192.168.2.1:8080/cert`로 설치합니다. `http://burp`는 열리지 않을 수 있으니 IP로 직접 접속합니다. 프로필 설치 → 설정 → 일반 → VPN 및 장치 관리 → 프로필 설치로 설치한 뒤, 설정 → 일반 → 정보 → 인증서 신뢰 설정에서 Burp CA를 전체 신뢰로 켭니다. 이 스위치가 꺼져 있으면 복호화가 안 되고, iOS 10.3부터 기본값으로 꺼져 있습니다.

안 되면 Burp에서 `.der` 파일을 저장해 AirDrop이나 메일로 아이폰에 보낸 뒤, 파일을 탭해 프로필 설치 → 전체 신뢰로 진행합니다.

pinning: 구글 앱은 인증서 고정이 있어서 CA만 설치하면 요청이 보이지 않을 수 있습니다.

```
BUNDLE="com.example.app"
objection -g "$BUNDLE" explore --startup-command "ios sslpinning disable"
```

대안은 `frida-multiple-unpinning`을 `--script`로 실행하거나 탈옥 트윅 `SSLKillSwitch2`를 쓰는 것입니다.

확인: HTTP history에 대상 API 요청이 찍히면 성공입니다. 복호화된 요청과 응답이 보이면 피닝이 풀린 상태라는 뜻입니다. 반대로 피닝이 살아 있으면 앱이 인증서를 거부해서 Burp에 요청이 보이지 않습니다.

## 3. Frida 진단

두 러너 모두 스크립트 앞에 objc/swift 브리지를 붙여 `create_script`하고, 로드 후 `sys.stdin.read()`로 대기합니다. `--host`로 frida-server 주소를 받아 `add_remote_device()`로 네트워크 기기에 붙습니다.

스폰: Frida가 앱을 직접 다시 실행합니다. 시작 코드와 초기화, 첫 네트워크 요청 때부터 훅이 붙습니다. 대신 로그인 세션 같은 상태는 초기화됩니다.

```
cd ~/workspace/frida-ios-android/ios/basics
BUNDLE="com.example.app"
"$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python" iOS_JSInjector_spawn.py --script diagnose_all.js --bundle "$BUNDLE" --host 192.168.2.3:27042
```

`BUNDLE` 값은 앞서 목록에서 확인한 실제 번들 ID로 바꿉니다. 순서는 spawn → attach → load → resume입니다. `resume`을 빼면 앱이 정지된 상태로 남습니다. CLI로 하려면 `frida -H 192.168.2.3:27042 -f "$BUNDLE" -l diagnose_all.js --no-pause`를 씁니다. `--no-pause`를 붙이지 않으면 시작 직후 멈춥니다.

어태치: 이미 실행 중인 앱에 붙습니다. PID는 앱을 다시 실행할 때마다 바뀌므로 매번 확인합니다.

```
cd ~/workspace/frida-ios-android/ios/basics
HOST=192.168.2.3
PID="689"
"$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python" iOS_JSInjector_attach.py --script diagnose_all.js --pid "$PID" --host "$HOST:27042"
```

종료는 Ctrl-D, 강제 종료는 Ctrl-C입니다.

`diagnose_all.js`는 WKWebView, JS↔native 브릿지, `NSURLSession`을 한 번에 훅하고 `send()`로 로그만 보냅니다. 요청을 고치지 않으므로 `--script`를 바꿔가며 여러 번 실행할 필요가 없습니다.

로그 접두 해석:

- `pid=` / `main=` / `ObjC=` — 탐색 결과. Swift/WebKit/CAPBridge 존재 여부.
- `hooked ...` — 훅 성공.
- `missing class/method ...` — 훅 실패. 앱 버전과 셀렉터가 다르므로 스크립트를 고쳐야 합니다.
- `WebView.loadRequest` / `evalJS` — WebView가 어디로 나가는지, 실행되는 JS.
- `Bridge.add` / `Bridge.msg...` — JS↔native 메시지.
- `URLSession` — 네이티브 HTTP. Burp에 잡히지 않는 요청도 여기서 확인합니다.

전체 클래스 스캔은 앱이 크래시될 수 있어서, 브릿지는 알려진 클래스(CAPBridge, CDVViewController)만 훅합니다.

개별 스크립트는 [detect.js](detect.js), [attach.js](attach.js), [hook_swift.js](hook_swift.js), [hook_webview.js](hook_webview.js)이고 `--script <파일명>`으로 실행합니다.

## 4. Burp 캡처와 디코드

Frida에서 찾은 URL과 파라미터를 Burp에서 확인하고, Repeater로 수정해 다시 보냅니다.

QUIC/UDP 트래픽은 Burp TCP 프록시에 잡히지 않을 수 있어서 Frida 로그로 보완합니다.

protobuf 응답이 깨져 보이는 건 TLS 복호화 실패가 아니라 바이너리 인코딩 때문입니다. `%3D%3D`는 URL 인코딩된 `==`이고 앞부분은 base64입니다. Burp에서 우클릭 → Send to Decoder → URL-decode → Base64-decode → Hex로 확인합니다. 또는 파일로 저장한 뒤:

```
protoc --decode_raw < payload.bin
```

`1: "ko"`, `2: "KR"`, `12: "Apple"`, `13: "iPhone8,4"`처럼 필드 번호와 값이 나옵니다. 이런 값은 언어, 국가, 기기 모델, OS 버전, UUID, 시간대 같은 기기 메타데이터입니다.

본인 기기와 계정에서 분석 목적으로만 사용합니다.
