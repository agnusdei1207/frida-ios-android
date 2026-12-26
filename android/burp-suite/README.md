# Galaxy S7 tcpdump/mitm relay/Burp Suite 분석

기준: 2026-12-26. 대상: Galaxy S7 (SM-G930S), codename herolte/herolteskt, Android 8.0, 루팅 기기. 루트 기기에서 tcpdump로 패킷을 캡처해 컴퓨터로 가져와 Wireshark로 보는 순서와, 그 트래픽을 MITM(Man-in-the-Middle) relay/Burp Suite로 연결하는 흐름을 정리했다.

현재 상태:
- ABI(Application Binary Interface): arm64-v8a (64비트)
- tcpdump: `/data/local/tmp/tcpdump`, 2,311,824 bytes, 4.99.7/1.11.1
- 권한: 현재 777, 권장 755/700
- `/data/local/tmp`: `dalvik-cache`, `frida-server-17.5.2-android-arm64`, `oat`, `tcpdump`
- 캡처/mitm/Burp: 아직 실행 전

## 1. 전제

- 루팅 기기 기준.

## 2. 기기/바이너리/설치

```bash
adb shell getprop ro.product.cpu.abi
adb shell getprop ro.product.cpu.abilist
```

- `arm64-v8a`/`x86_64`는 64비트, `armeabi-v7a`/`x86`은 32비트. tcpdump 바이너리는 기기 유저스페이스에 맞아야 함. 안 맞으면 `Exec format error`.
- `uname -m`은 커널 기준 보조 정보. 커널이 64비트여도 유저스페이스가 32비트면 32비트 바이너리가 필요할 수 있음.
- 64비트 배포본: https://www.androidtcpdump.com/android-tcpdump/downloads64bit
- 소스 빌드: https://www.tcpdump.org/
- `/data/local/tmp`에 push하는 걸 권장. 시스템 파티션 수정(`/system/xbin`)은 한 번 캡처엔 비권장. `/sdcard`에는 바이너리 대신 캡처 파일만.

adb(Android Debug Bridge)로 push:

```bash
adb push ~/Downloads/tcpdump /data/local/tmp/tcpdump
adb shell
su
cd /data/local/tmp
chmod 755 tcpdump
./tcpdump --version
```

- `su` 후 프롬프트가 `#`인지 확인. `$`면 권한 승인 실패.
- 현재 777이면 755/700으로 좁히는 걸 권장. 777도 동작하지만 모든 사용자에게 쓰기 권한을 줌.
- `--version`이 나오면 바이너리/아키텍처/권한은 정상.

## 3. 캡처/인터페이스 확인

```bash
./tcpdump -D
```

- 지원되면 인터페이스 목록이 나옴. 안 되면 `ip link show` 또는 `ifconfig -a`.
- 이번 세션: `1.wlan0 [Up, Running, Wireless]`, `2.any`, `3.lo`, `4.p2p0`, `5.umts_dm0`, `6.rmnet0`~`13.rmnet7`, `14.sit0`, `15.ip6tnl0`, `16.nflog`, `17.nfqueue`.
- `-i`는 선택이지만 인터페이스가 여러 개면 `wlan0`처럼 지정. `-i any`는 모든 인터페이스 가상 캡처(promiscuous 아님).
- `/sdcard`가 안 되면 `/data/local/tmp/capture.pcap`에 쓰고 pull.

```bash
./tcpdump -i wlan0 -s 0 -w /sdcard/capture.pcap
```

- `-s 0`: 전체 패킷. `-w`: 저장 파일. 멈추는 건 Ctrl+C. 필요 시 `-c 100`처럼 개수 제한.
- 트래픽 전에 시작. 앱 조작 후에 시작하면 그 전 요청은 안 잡힘.

## 4. 가져오기/분석

기기 셸에서 `exit` 후 adb(Android Debug Bridge)로 pull:

```bash
adb pull /sdcard/capture.pcap .
```

- `/data/local/tmp`에 저장했으면 `adb pull /data/local/tmp/capture.pcap .`
- Wireshark/tshark로 열기. 패킷 흐름과 애플리케이션 프로토콜 재조립 확인.
- TLS(Transport Layer Security) 내부는 암호화되어 안 보임. 복호화는 프록시/키/세션 키 등 별도.

## 5. mitm relay/Burp Suite 연결

강의 예시 값(`192.168.0.14`, `192.168.0.104`, `192.168.0.100`, `9999`, `normaltic`)은 예시. 실제 값으로 바꾼다.

1. tcpdump로 목적지 확인. 예: `192.168.0.14:9999`, 리다이렉트 대상 `192.168.0.104:9999`.
2. 단말에서 서버로 가는 TCP(Transmission Control Protocol) 트래픽을 진단 컴퓨터로 DNAT(Destination Network Address Translation):

```bash
iptables -A OUTPUT -t nat -p tcp -d 192.168.0.104 --dport 9999 -j DNAT --to-destination 192.168.0.100:9999
iptables -t nat -L OUTPUT -n --line-numbers
```

3. 진단 컴퓨터에서 MITM(Man-in-the-Middle) relay 실행:

```bash
python2 mitm_relay.py -l 192.168.0.100 -p 127.0.0.1:8888 -r 9999:192.168.0.104:9999
```

`python2`는 강의 예시. 환경에 맞게 python/경로/주소/프록시 설정을 바꾼다.

4. 앱에서 `normaltic` 같은 문자열을 보내 Burp Suite Proxy 히스토리에 요청이 잡히는지 확인. `X-Mitm-Relay-To`/`X-Mitm-Relay-From` 헤더와 페이로드가 보인다. 암호화된 웹 트래픽은 TLS로 Burp에서 안 보일 수 있어, 진단용 인증서/프록시 설정과 Frida/Brida의 SSL(Secure Sockets Layer) 우회를 함께 본다.
5. 테스트 후 DNAT 규칙을 삭제:

```bash
iptables -t nat -D OUTPUT <번호>
```

주의: 루팅/테스트/승인된 범위에서만. DNAT/릴레이가 남으면 일반 통신이 프록시로 갈 수 있어 정리 후 확인.

## 6. SSL Pinning/Code Patch 참고

- Frida: TLS/SSL 핸드셰이크에서 서버 인증서 검증을 후킹해 진단용 인증서를 통과시킨다.
- Brida: Burp Suite 플러그인으로 Frida 스크립트를 로드하고 리턴값 변조/메서드 트레이싱을 GUI(Graphical User Interface)로 보조한다.
- Code Patch: Smali는 가독성/수정성이 좋아 우선 선택. 네이티브 핵심 로직은 `.so`를 패치. 리패키징(Repackaging)/재서명(Signing)/재설치 주기가 길어 비용이 큼.
- IDA(Interactive Disassembler): 분기/Hex/ARM(Advanced RISC Machine) 코드 확인 후 `Patch program` -> `Change byte` -> `Apply patches`로 조건 변경.

## 7. 문제 해결/정리

- `Operation not permitted`: 설정/권한 확인. `No such device`: `-D`/`ip link show`로 인터페이스 확인. `Permission denied`: 경로/쓰기 위치 확인. `/sdcard`가 안 되면 `/data/local/tmp`.
- `Exec format error`: ABI 확인. 빈 캡처: 트래픽/인터페이스/VPN/프록시 확인. Wireshark에 암호화만 보임: TLS 키/프록시/세션 키 확인. `adb pull` 실패: 셸에서 `exit` 후 경로 확인.
- 다시 캡처할 거면 tcpdump는 유지. frida-server는 후킹에 쓰므로 지우지 말 것. 필요하면 `rm /data/local/tmp/tcpdump`.
- 원본/승인된 기기에서만. 777 대신 755/700, TLS 필요하면 프록시/키 준비.