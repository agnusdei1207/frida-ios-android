# iOS advanced

연결·관찰 셋팅은 [basics/README.md](../basics/README.md). 여기서는 정적 분석으로 찾은 함수를 Frida로 후킹해 인증을 우회합니다.

대상: DVIA-v2 → Runtime Manipulation → Login Method 1
핵심: Ghidra로 `+[LoginValidate isLoginValidated]`를 찾고, Frida `Interceptor`로 리턴값 `0x0`을 `0x1`로 바꿔 인증 성공으로 만듭니다.

강의는 Hopper였지만 Ghidra, IDA도 같은 원리입니다. UI 문자열은 조건 분기의 결과물이고, 분기 직전 검증 함수의 리턴값을 바꾸면 인증 상태가 뒤집힙니다.

## 정적 분석 (Ghidra)

1. 복호화한 iOS 실행 바이너리를 Ghidra 프로젝트에 넣고 CodeBrowser로 엽니다. Auto Analysis가 끝나고 Symbol Tree의 Functions/Classes가 채워지면 준비 완료입니다. AArch64와 Objective-C 메타데이터 분석이 포함돼야 합니다.

2. Window → Defined Strings에서 `Incorrect Username or Password`를 검색합니다. 결과를 더블클릭하면 Listing의 cstring 위치로 이동합니다.

3. 문자열에 커서를 두고 `X` 키를 누릅니다. 우클릭 → References → Show References to Address도 같습니다. 로그인 버튼 핸들러(`loginMethod1Tapped:` 계열)로 이어지는 참조를 골라 Decompile 창에서 흐름을 봅니다.

4. 성공 문자열과 실패 문자열로 갈라지는 분기(`tbz w0, #0x0, ...`) 직전을 봅니다. `+[LoginValidate isLoginValidated]` 호출이 있고, 이 함수는 항상 `0`(False)을 리턴합니다.

5. 확보한 클래스 `LoginValidate`와 메서드 `+ isLoginValidated`가 동적 후킹의 키가 됩니다.

Listing은 분기 명령어와 레지스터 흐름을 보고, Decompile은 제어 구조를 교차 검증합니다.

## Frida 후킹

[login_bypass.js](login_bypass.js):

```js
if (!ObjC.available) throw new Error("ObjC unavailable");

var cls = ObjC.classes["LoginValidate"];
if (!cls) throw new Error("LoginValidate not found");

var addr = cls["+ isLoginValidated"].implementation;

Interceptor.attach(addr, {
  onEnter: function (args) {
    console.log("[+] isLoginValidated called");
  },
  onLeave: function (retval) {
    console.log("[-] original: " + retval.toInt32());
    retval.replace(0x1);
    console.log("[+] patched: " + retval.toInt32());
  }
});
```

`ObjC.available`로 런타임을 확인하고, `ObjC.classes`로 클래스를 조회하고, `.implementation`으로 함수 주소를 얻어 `Interceptor.attach`에 넣습니다. `onEnter`는 진입 로그, `onLeave`의 `retval.replace(0x1)`이 우회 지점입니다.

## 실행 (spawn)

초기 진입부터 훅을 붙이려면 앱을 종료한 뒤 spawn으로 시작합니다. 번들 ID는 먼저 확인합니다.

```zsh
frida-ps -H 192.168.2.3 -ai | grep -i dvia
```

```bash
cd ~/workspace/frida-ios-android/ios/advanced
BUNDLE="com.highaltitudehacks.DVIAswiftv2"
"$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python" ../basics/iOS_JSInjector_spawn.py --script login_bypass.js --bundle "$BUNDLE" --host 192.168.2.3:27042
```

`BUNDLE` 값은 위 명령으로 확인한 실제 번들 ID로 바꿉니다. 아이디·비밀번호를 아무거나 넣고 Login Method 1을 누르면 원래 `0x0`이 `0x1`로 바뀌며 성공 팝업이 뜹니다. 이미 켜진 앱에 붙이려면 basics의 attach 러너를 쓰면 됩니다. spawn은 앱을 재시작하므로 로그인 세션 같은 상태는 날아갑니다.

## 정리

- 문자열 → XREF → 버튼 핸들러 → 조건 분기 → 검증 함수 순으로 따라가면 빠릅니다.
- 정적 분석에서 얻은 클래스·메서드명이 `ObjC.classes` 조회와 `implementation` 주소 바인딩의 키입니다.
- 인증 우회는 새 함수를 만드는 게 아니라 기존 검증 함수의 리턴값을 바꾸는 것뿐입니다.
