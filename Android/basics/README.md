# Android basics

탈옥된 안드로이드 기기에서 frida-server를 올리고, 호스트에서 프로세스를 확인하는 흐름입니다. 이 상태에서 DIVA 같은 앱에는 JSInjector_attach.py로 attach합니다.

## 준비

- USB 디버깅을 켜고 USB로 연결한 기기. 기기 화면에서 USB 디버깅 승인을 눌러야 합니다.
- PC의 adb와 frida-tools. frida-server 버전은 호스트의 frida 버전과 맞추세요. 예시는 17.32.0입니다.
- root 또는 탈옥으로 su를 쓸 수 있는 상태

## 실행

1. adb devices로 기기를 확인합니다. unauthorized가 뜨면 기기 화면의 USB 디버깅 승인을 허용하고 다시 확인합니다. 예: `adb devices`
2. adb shell로 들어간 뒤 su를 실행합니다. 예: `adb shell`
3. 임시 폴더로 이동합니다. 예: `cd /data/local/tmp`
4. 기기에 frida-server 바이너리가 없으면 PC에서 밀어 넣습니다. 파일명은 frida-server-<버전>-android-arm64 형태입니다. 이미 있으면 이 단계는 건너뜁니다.
5. 실행 권한을 주고 백그라운드로 띄웁니다. 예: `chmod 755 ./frida-server-17.32.0-android-arm64` 다음에 `./frida-server-17.32.0-android-arm64 &`
6. 호스트에서 프로세스를 확인합니다. 예: `frida-ps -Uai`. DIVA가 보이면 서버 연결이 된 것입니다.
7. 그 다음 Android 폴더에서 스크립트로 attach합니다. 예: `python JSInjector_attach.py --script attach.js --pid <PID>`

## 확인과 주의

- frida-ps -Uai가 계속 Waiting for USB device to appear로 멈추면 서버나 연결 문제입니다. 기기 승인, adb devices, 기기에서 서버가 떠 있는지 순서대로 봅니다.
- 서버와 호스트의 frida 버전이 크게 다르면 붙어도 스크립트 로드에서 실패할 수 있습니다. 버전을 맞추는 편이 안전합니다.
- /data/local/tmp는 다른 경로보다 쓰기나 실행이 수월해서 서버 실행 위치로 씁니다. adb 셸을 닫으면 서버가 죽을 수 있어서 계속 써야 하면 nohup으로 띄웁니다.
- 재부팅하면 서버는 다시 띄워야 합니다. 자동 시작은 별도 설정이 필요합니다.