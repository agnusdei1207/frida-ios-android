# spawn

Frida가 앱을 새로 실행하고, 앱 초기화 이전이나 시작 직후에 스크립트를 로드하는 방식입니다. 부팅 루틴, 초기 생성자, 첫 네트워크 요청처럼 attach로 놓치는 시점을 잡거나 같은 조건으로 앱을 다시 띄워 반복 관측할 때 씁니다. 앱 프로세스는 새로 뜨므로 메모리 상태는 초기화되지만, 앱 데이터나 로그인 상태는 보존될 수 있습니다. 이미 실행 중인 앱이 있으면 먼저 종료합니다. 특정 상태만 보면 [attach](../attach/attach.md)가 맞습니다.

## 파일

- `spawn/spawn.js` — 스폰 시점에 로드해 프로세스/앱/액티비티/웹뷰/명령/URL 관찰을 하는 스크립트입니다. PID만 보내던 최소 스크립트가 아니라 시작 시점과 초기 요청을 보는 용도입니다.
- 스폰은 frida CLI의 `-f`(`--file`)를 기본으로 씁니다. `spawn/JSInjector_spawn.py`는 선택 사항인 Python spawn 래퍼이고, `attach/JSInjector_attach.py`는 attach 전용 선택 래퍼입니다.

## 관찰 항목

- 프로세스: PID, 아키텍처, 메인 모듈, 네이티브 라이브러리 목록.
- 앱: 패키지명, 버전, targetSdk, 앱 라벨, 선언한 액티비티와 exported 여부, 요청한 권한.
- 액티비티: onCreate/onResume/onPause/onDestroy와 인텐트 액션.
- 웹뷰: loadUrl URL, addJavascriptInterface 객체/이름, shouldOverrideUrlLoading URL.
- 명령/URL: Runtime.exec 명령과 http/https URL 생성.

이 스크립트는 관찰 중심입니다. 앱 동작을 바꾸려는 목적이 아니고, 훅이 앱을 불안정하게 만들면 해당 훅을 빼고 다시 테스트합니다. 출력에 URL, 명령, 권한이 포함될 수 있으므로 로그를 민감 정보로 취급합니다. OkHttp나 네이티브 HTTP처럼 이 스크립트에 없는 경로는 앱 스택에 맞춰 훅을 추가합니다.

## 사용

실행 중인 앱을 종료합니다. `am`은 Activity Manager(액티비티 관리자) 명령이고, `force-stop`은 앱 프로세스를 강제 종료하는 옵션입니다. 앱 삭제나 데이터 삭제는 아닙니다.

```bash
adb -s ce10171ad14cbc1501 shell am force-stop jakhar.aseem.diva
```

`-s`는 기기 시리얼 지정이고, 시리얼은 기기마다 다르니 `adb devices` 값으로 바꿉니다.

basics 폴더에서 스폰합니다. `-D`(`--device`)는 기기 ID, `-f`(`--file`)는 spawn, `-l`(`--load`)은 스크립트 로드입니다.

```bash
cd ~/workspace/frida-ios-android/android/basics
frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l spawn/spawn.js
```

`spawn pid=...`나 `spawned pid=...`가 나오면 스크립트가 로드된 것입니다. 이 값은 출력일 뿐 입력값이 아니며, 스폰에는 PID를 넣지 않습니다. 그 PID에 다른 스크립트를 다시 붙일 때만 attach 경로에서 PID로 씁니다. CLI는 앱을 이어서 실행합니다. 시작 직후 멈춰 두려면 `--pause`를 붙입니다(스폰 후 메인 스레드를 멈춘 채 둠). 이 상태에서 훅이 먼저 설치되는지 확인한 뒤 재개합니다.

그 PID에 다른 스크립트를 더 붙이려면 attach로 실행합니다.

```bash
cd ~/workspace/frida-ios-android/android/basics
frida -D ce10171ad14cbc1501 -p 30983 -l attach/attach.js
```

이미 스폰 시점에 로드된 세션과는 별개입니다. `-l` 경로는 현재 작업 폴더 기준입니다. 위 `30983`은 예시 PID이고 실제 값은 `pidof`로 확인합니다.

## Python 래퍼

기본은 위 CLI 명령이다. `spawn/JSInjector_spawn.py`는 같은 스폰 일을 하는 선택 래퍼다. 이 래퍼는 `frida -f`를 호출하는 얇은 파이썬 스크립트고, `--package`가 필수이며 PID는 받지 않는다.

```bash
cd ~/workspace/frida-ios-android/android/basics
/usr/bin/python3 spawn/JSInjector_spawn.py --script spawn/spawn.js --package jakhar.aseem.diva --device ce10171ad14cbc1501
```

`--device`는 기기가 여러 개일 때 쓴다. 이 래퍼는 CLI를 호출하므로 스폰에는 PID가 없다.

## 확인과 문제

- `spawn pid=`나 `spawned pid=...`가 안 보이면 앱 종료와 패키지명을 확인합니다. 앱이 이미 실행 중이면 스폰이 실패할 수 있으니 force-stop 후 다시 시도합니다.
- 스폰 직후 앱이 죽거나 훅이 적용되지 않으면 최소 스크립트로 먼저 로드되는지 확인하고, 후킹 대상을 앱 버전에 맞게 고칩니다. 초기 실행 시점에 없는 심볼을 훅하면 앱이 죽을 수 있습니다.
- 패키지/액티비티/권한 조회는 ROM과 Android 버전에 따라 필드 접근이 다를 수 있습니다. 스크립트는 오류를 한 줄 보내고 계속 진행하도록 되어 있습니다.
- 특정 훅에서 앱이 죽으면 그 훅을 잠시 끄고 어떤 관찰이 원인인지 나눕니다. 웹뷰나 명령 실행 훅은 앱 동작에 영향을 줄 수 있으니 테스트 기기에서만 씁니다.
- 클라이언트와 기기 서버 버전은 attach와 같이 17.5.2로 맞춥니다. 17.6.0 이상은 삼성 android 9에서 서버 세그폴트 회귀가 있어 올리지 않습니다(`frida/frida#3715`).