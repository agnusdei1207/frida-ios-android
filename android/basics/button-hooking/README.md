# button hooking

이 폴더의 `button.js` 하나로 `HardcodeActivity.access`를 후킹한다. 스폰과 어태치 모두 같은 파일을 쓰고, 차이는 Frida 실행 방식뿐이다. 대상 클래스와 메서드는 jadx의 코드 화면과 전체 검색 결과에서 확인한다. jadx 사용법은 [jadx](../../jadx/README.md)를 보고, 실행 흐름은 [attach](../attach/attach.md)와 [spawn](../spawn/spawn.md)를 본다.

## 후킹 대상

`HardcodeActivity.access(View)`는 EditText 값을 `"vendorsecretkey"`와 비교해 성공과 실패 Toast를 띄운다. `button.js`는 원래 구현을 호출하면서 호출 시점과 반환 값을 `send`로 출력한다. 대상 패키지는 `jakhar.aseem.diva`다.

## 스폰

PID가 필요 없다. 아래 명령에는 `--pid`를 넣지 않는다. 출력되는 `spawned pid=...`는 결과값이다. 앱이 이미 떠 있으면 먼저 종료한 뒤 이 폴더에서 앱을 띄우면서 스크립트를 로드한다.

```bash
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
```

```bash
frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l button.js
```

`HardcodeActivity` 화면이 떠서 버튼을 누르면 `function calling`과 반환 값이 출력된다. spawn 직후 그 활동이 시작되지 않았을 수 있으니 화면을 열어 확인한다. `Java.use` 클래스 로드 오류가 나면 활동을 먼저 띄운 뒤 attach로 전환한다.

## 어태치

이미 떠 있는 앱에 붙일 때만 PID가 필요하다. PID를 확인한 뒤 같은 `button.js`를 CLI로 로드한다.

```bash
adb -s ce10171ad14cbc1501 shell 'su -c "pidof jakhar.aseem.diva"'
```

```bash
frida -D ce10171ad14cbc1501 -p 30983 -l button.js
```

`attach/JSInjector_attach.py`는 attach 전용이라 버튼에는 쓰지 않는다. `30983`은 예시 PID이고 실제 값은 `pidof`로 확인한다. `--pid` 대신 `frida -p`를 쓰는 이유가 여기 있다. 기기가 여러 개면 `-D`에 S7 시리얼을 지정한다.