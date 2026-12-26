# Brida 설정 (iOS)

Burp → Brida → Frida 연결을 바로 재현할 수 있도록 정리한 설정입니다. `/usr/bin/python3` 하나로 frida와 Pyro4를 함께 씁니다.

## 1. 성공 기준

Brida 콘솔에 아래 두 줄이 보이면 정상입니다.

```text
Start Pyro server command: "/usr/bin/python3" -i ".../bridaServicePyro.py" localhost 9999
Pyro server started correctly
```

확인 명령:

```bash
lsof -nP -iTCP:9999 -sTCP:LISTEN
# → Python ... TCP 127.0.0.1:9999 (LISTEN)
```

Brida 화면에는 `Server status: RUNNING`(초록색)이 표시됩니다.

## 2. Brida Configurations 탭 설정값

- Use virtual env: 체크 해제
- Python binary path: `/usr/bin/python3`
- Pyro host: `localhost`
- Pyro port: `9999`
- Frida JS files folder: `$HOME/workspace/frida-ios-android/ios/brida` (폴더이지 파일이 아님)
- Application ID: `org.test.application`
- 모드: Frida Remote (선택됨)

JS 폴더에 `brida.js`, `bridaFunctions.js`, `iosDefaultHooks.js`가 없으면 `Create default JS files` 버튼을 누릅니다. 설정을 바꾼 뒤에는 `Save settings to file` → `Start server`를 누릅니다.

가장 흔한 실수는 Python 경로를 Frida JS files folder에 넣고 Python binary path를 `/opt/homebrew/bin/python3`으로 두는 것입니다. 모듈 검색은 Python binary path 하나로 결정됩니다.

## 3. 환경

- `/usr/bin/python3` 3.9.6
- user site-packages: `~/Library/Python/3.9/lib/python/site-packages`
- frida 17.5.2, frida-tools 14.5.2, Pyro4 4.82

확인:

```bash
/usr/bin/python3 -c "import frida, Pyro4; print(frida.__version__, Pyro4.__version__)"
# → 17.5.2 4.82
```

Homebrew python3는 이 저장소의 frida를 쓰지 않습니다. Frida 관련 명령은 `/usr/bin/python3` 절대 경로로 고정합니다.

## 4. 트러블슈팅

- `Cannot run program "/usr/bin/python": Exec failed, error: 2` — macOS에 `/usr/bin/python`이 없어서 발생합니다. Python binary path를 `/usr/bin/python3`으로 바꿉니다.
- `ModuleNotFoundError: No module named 'frida'` — PATH의 `python3`가 Homebrew를 가리킬 때 발생합니다. Python binary path를 `/usr/bin/python3`으로 바꿉니다.
- 위 에러가 계속됨 — 경로를 Frida JS files folder에 넣은 경우입니다. Python binary path에 넣습니다.
- `FileNotFoundError: [Errno 2] No such file or directory (os.getcwd() / Path.cwd())` — CWD(현재 작업 디렉터리)가 삭제된 상태에서 pip가 시작할 때 `getcwd()`를 호출해 발생합니다. `cd ~` 후 실행합니다.

CWD는 Current Working Directory, 즉 현재 작업 디렉터리입니다. 상대 경로의 기준이며, 셸이 들어간 폴더가 삭제되면 `pwd`는 예전 경로를 보여주지만 `os.getcwd()`는 에러 2를 던집니다. `cd ~`는 폴더를 살리는 게 아니라 존재하는 곳으로 이동하는 명령입니다.

## 5. 좀비 프로세스 (필요할 때만)

실패한 시도는 `-i` 옵션 때문에 에러가 난 뒤에도 인터프리티브 셸로 남습니다. PID는 매번 바뀌므로 고정 숫자를 쓰지 말고 다시 조회합니다.

```bash
pgrep -f bridaServicePyro.py
lsof -t -iTCP:9999 -sTCP:LISTEN        # 진짜 서버 PID

KEEP=$(lsof -t -iTCP:9999 -sTCP:LISTEN)
for p in $(pgrep -f bridaServicePyro.py); do
  [ "$p" != "$KEEP" ] && kill "$p"
done
```

## 6. 다음 단계

1. Brida → Configurations에서 위 값을 확인합니다.
2. `Start server`를 눌러 `Pyro server started correctly`가 뜨는지 봅니다.
3. 처음이라면 `Create default JS files`를 누릅니다.
4. `Attach application` 또는 `Spawn application`으로 후킹을 시작합니다.
