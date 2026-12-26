# Brida 설정 (Android)

Burp Suite의 Brida 탭에서 Frida를 연결하는 최소 설정입니다. 스크린샷은 `Configurations` 탭 상태입니다.

![Brida Configurations](brida-config.png)

## 사전

- 기기에 frida-server 실행, USB 디버깅 승인
- `/usr/bin/python3`에 Pyro4 설치: `/usr/bin/python3 -m pip install --user "Pyro4==4.82"`

```bash
/usr/bin/python3 -c "import frida, Pyro4; print(frida.__version__, Pyro4.__version__)"
```

기대 출력은 `17.5.2 4.82`입니다.

## 설정

- Use virtual env: 체크 해제
- Python binary path: `/usr/bin/python3`
- Pyro host: `localhost`
- Pyro port: `9999`
- Frida USB 선택. 원격이면 Frida Remote와 Host:port, 기기가 여러 개면 Device ID에 시리얼 입력
- Application ID(spawn) 또는 PID(attach): 패키지명 또는 PID. 예시는 `jakhar.aseem.diva`
- Frida JS files folder: `$HOME/workspace/frida-ios-android/android/brida`. 비어 있으면 `Create default JS files`로 생성

스크린샷은 예시 설정이다. Python binary path가 다른 경로로 되어 있으면 `/usr/bin/python3`로 바꾸고, Frida USB와 실제 패키지명(또는 PID)을 넣는다.

## 실행 순서

1. `Save settings to file`
2. `Start server` → `Server status: RUNNING` 확인
3. `Spawn application` 또는 `Attach application` → `Application status: HOOKED` 확인
4. `JS Editor`, `Hooks and functions`에서 후킹 확인

서버가 안 뜨면 `/usr/bin/python3`에 frida와 Pyro4가 모두 있는지 위 확인 명령으로 본다.
