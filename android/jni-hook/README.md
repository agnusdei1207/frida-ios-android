# JNI delayed hook

DIVA 앱에서 `libdivajni.so`가 나중에 로드되는 시점에 JNI(Java Native Interface) export를 후킹하는 실습입니다. `Hardcode2Activity`에서 `DivaJni`가 초기화되며 `System.loadLibrary("divajni")`가 실행되고 `dlopen` 또는 `android_dlopen_ext`가 호출됩니다. 로드가 끝난 뒤 export를 찾아 후킹합니다.

## 파일

- `hook.js` — `dlopen`/`android_dlopen_ext`를 감시하고, `libdivajni.so` 로드 후 `Java_jakhar_aseem_diva_DivaJni_access`를 한 번 후킹합니다.
- `list_modules.js` — 로드된 모듈과 `libdivajni.so`의 함수 export를 출력합니다.

## 환경

frida-server가 기기에 떠 있고 USB(Universal Serial Bus, 범용 직렬 버스) 디버깅이 승인된 상태에서 실행합니다. 공통 준비는 [frida-server](../frida-server.md)를 봅니다. frida 17.5.2 기준이며, 17.6.0 이상은 삼성 Android 9 세그폴트 회귀가 있어 올리지 않습니다.

## 실행

1. DIVA 앱을 실행하고 PID(Process Identifier, 프로세스 식별자)를 확인합니다.

```bash
adb -s ce10171ad14cbc1501 shell 'su -c "pidof jakhar.aseem.diva"'
```

2. 로드 전 모듈을 확인한 뒤, 앱에서 `Hardcoding Issues Part 2`를 열고 다시 확인합니다.

```bash
cd ~/workspace/frida-ios-android/android/jni-hook
frida -D ce10171ad14cbc1501 -p 30983 -l list_modules.js
```

로드 전에는 `[!] libdivajni.so not loaded`, 로드 후에는 `EXPORT Java_jakhar_aseem_diva_DivaJni_access`가 보여야 합니다.

3. 앱을 재시작하고 로드 전에 `hook.js`를 붙입니다.

```bash
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
```

앱을 다시 실행한 뒤 새 PID로 붙입니다.

```bash
frida -D ce10171ad14cbc1501 -p <NEW_PID> -l hook.js
```

4. 앱에서 `Hardcoding Issues Part 2`를 누르면 `[+] hooked ...`, 버튼을 누르면 호출과 반환 값이 출력됩니다.

```text
[*] watching dlopen
[*] watching android_dlopen_ext
[*] loaded /data/app/.../lib/arm64/libdivajni.so
[+] hooked Java_jakhar_aseem_diva_DivaJni_access
[>] Java_jakhar_aseem_diva_DivaJni_access called
[<] Java_jakhar_aseem_diva_DivaJni_access output=0
```

`ce10171ad14cbc1501`은 기기 시리얼, `30983`은 예시 PID입니다. 실제 값은 `adb devices`, `pidof`로 확인합니다.

## 확인

- `hook.js`에서 export를 찾지 못하면 `list_modules.js`의 `EXPORT` 줄로 정확한 이름을 확인해 `TARGET_SYMBOL`을 고칩니다. 다른 export는 `Java_jakhar_aseem_diva_DivaJni_initiateLaunchSequence`입니다.
- `[*] watching`만 출력되면 이미 라이브러리가 로드된 뒤에 붙인 경우가 많습니다. 앱을 재시작하고 다시 붙입니다.
- 테스트 기기에서만 사용합니다.
