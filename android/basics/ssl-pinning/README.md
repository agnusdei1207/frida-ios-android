# SSL Pinning 우회

SSL Pinning은 TLS(Transport Layer Security) 핸드셰이크에서 앱에 고정한 인증서/공개키와 서버 인증서를 비교해 MitM(Man-in-the-Middle, 중간자 공격)을 막는 기법이다. 우회 지점은 검증 계층에 따라 Java `SSLContext`, OkHttp `CertificatePinner`, 네이티브 BoringSSL/libssl로 나뉜다.

## 파일

- `SslPinningSetup.java` — 번들 인증서를 `KeyStore`에 넣어 고정된 `SSLSocketFactory`를 만드는 예시. `R.raw.cert`는 실제 리소스로 바꾼다.
- `re_pin.js` — `/data/local/tmp/cert-der.crt`를 진단 CA로 신뢰하게 `SSLContext.init`을 후킹한다.

## 실행

frida-server와 USB 디버깅이 준비된 상태에서 `SSLContext.init` 호출 전에 스크립트를 붙인다.

```bash
cd ~/workspace/frida-ios-android/android/basics/ssl-pinning
frida -D ce10171ad14cbc1501 -p 30983 -l re_pin.js
```

`ce10171ad14cbc1501`은 기기 시리얼, `30983`은 예시 PID다. 실제 값은 `adb devices`, `pidof`로 확인한다.

## Code Patch

런타임 후킹이 어려울 때는 smali나 `.so`를 직접 수정한다. Frida 탐지를 피하고 패치가 유지되지만, 무결성 검사와 재서명/재설치 비용이 있다.
