# Brida 치트시트 (macOS / pipx 기준)

Burp → Brida → Frida 연결을 다음에 바로 재현할 수 있도록 정리한 메모입니다. 2026-12-09 기준으로 Pyro 서버가 정상적으로 실행되는 것까지 확인했습니다.

이 문서는 Burp Brida 플러그인 설정용입니다. 저장소의 `fridapy` alias가 가리키는 pipx venv에 Pyro4를 넣어 쓰는 예시입니다.

## 1. 성공 기준

Brida 콘솔에 아래 두 줄이 보이면 정상입니다.

```text
Start Pyro server command: "$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python" -i ".../bridaServicePyro.py" localhost 9999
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
- Python binary path: `$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python`
- Pyro host: `localhost`
- Pyro port: `9999`
- Frida JS files folder: `$HOME/workspace/frida-ios-android/ios/brida` (폴더이지 파일이 아님)
- Application ID: `org.test.application`
- 모드: Frida Remote (선택됨)

JS 폴더에 `brida.js`, `bridaFunctions.js`, `iosDefaultHooks.js`가 없으면 `Create default JS files` 버튼을 누릅니다. 설정을 바꾼 뒤에는 `Save settings to file` → `Start server`를 누릅니다.

가장 흔한 실수는 Python 경로를 Frida JS files folder에 넣고 Python binary path를 `/opt/homebrew/bin/python3`으로 두는 것입니다. 모듈 검색은 Python binary path 하나로 결정됩니다.

Use virtual env를 체크할 때의 대안:

- `Virtual env folder`: `$HOME/Library/Application Support/pipx/venvs/frida-tools/`
- Brida가 뒤에 `bin/python`을 자동으로 붙입니다. (jar 역컴파일로 확인)

## 3. 환경 구조

```text
brew python3 = /opt/homebrew/bin/python3  (Python 3.15.3, 엔진/공용 창고)
   └─ pipx가 이 엔진으로 venv 생성: ~/Library/Application Support/pipx/venvs/frida-tools/
        ├─ frida        17.5.2
        ├─ frida-tools  14.5.2
        └─ Pyro4         4.82   (pipx inject로 추가됨)
```

위 숫자는 이 문서의 17.5.2 기준 예시입니다. 실제 버전은 `frida --version`으로 확인합니다.

- 두 파이썬의 실행 바이너리는 같습니다(`python3.15` 심링크).
- 다른 것은 `site-packages`뿐입니다.
  - brew: `/opt/homebrew/lib/python3.15/site-packages` → frida 없음
  - venv: `~/Library/Application Support/pipx/venvs/frida-tools/lib/python3.15/site-packages` → frida + Pyro4 있음
- `pyvenv.cfg`의 `include-system-site-packages = false`로 서로 격리되어 있습니다.

확인:

```bash
"$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python" -c "import frida, Pyro4; print(frida.__version__, Pyro4.__version__)"
# → 17.5.2 4.82

/opt/homebrew/bin/python3 -c "import frida"   # ModuleNotFoundError (정상)
```

brew JDK `openjdk@25`는 설치돼 있지만 keg-only라 PATH에 없습니다. jar를 풀 때만 `/opt/homebrew/opt/openjdk@25/bin/javap -c -p -classpath <tmp> burp.BurpExtender`를 씁니다.

## 4. 트러블슈팅

- `Cannot run program "/usr/bin/python": Exec failed, error: 2` — macOS에 `/usr/bin/python`이 없어서 발생합니다. Python binary path를 바꿉니다.
- `ModuleNotFoundError: No module named 'frida'` (맨 이름 `python3`가 Homebrew를 가리킬 때) — frida는 venv에만 설치되어 있습니다. `$HOME/Library/Application Support/pipx/venvs/frida-tools/bin/python`으로 바꿉니다.
- 위 에러가 계속됨 — 경로를 Frida JS files folder에 넣은 경우입니다. Python binary path에 넣습니다.
- `FileNotFoundError: [Errno 2] No such file or directory (os.getcwd() / Path.cwd())` — CWD(현재 작업 디렉터리)가 삭제된 상태에서 pip/pipx가 시작할 때 `getcwd()`를 호출해 발생합니다. `cd ~` 후 실행합니다.
- `pyro4 is already installed ... Not modifying` — 이미 주입된 정상 상태입니다. 아무것도 하지 않습니다.

CWD는 Current Working Directory, 즉 현재 작업 디렉터리입니다. 상대 경로의 기준이며, 셸이 들어간 폴더가 삭제되면 `pwd`는 예전 경로를 보여주지만 `os.getcwd()`는 에러 2를 던집니다. `cd ~`는 폴더를 살리는 게 아니라 존재하는 곳으로 이동하는 명령입니다.

## 5. pipx 유지보수

```bash
cd ~
pipx list
pipx inject frida-tools Pyro4          # 이미 설치됨
pipx upgrade --include-injected frida-tools  # Pyro4 유지하면서 업그레이드
```

`--include-injected` 없이 upgrade하면 주입한 Pyro4가 빠질 수 있습니다. `~/.local/bin/frida*`는 venv 실행 파일로 가는 심링크라서, 그냥 `frida-ps`를 쳐도 pipx venv가 실행됩니다.

## 6. 좀비 프로세스 (필요할 때만)

실패한 시도는 `-i` 옵션 때문에 에러가 난 뒤에도 인터프리티브 셸로 남습니다. PID는 매번 바뀌므로 고정 숫자를 쓰지 말고 다시 조회합니다.

```bash
pgrep -f bridaServicePyro.py
lsof -t -iTCP:9999 -sTCP:LISTEN        # 진짜 서버 PID

KEEP=$(lsof -t -iTCP:9999 -sTCP:LISTEN)
for p in $(pgrep -f bridaServicePyro.py); do
  [ "$p" != "$KEEP" ] && kill "$p"
done
```

`ps`에 `/opt/homebrew/Cellar/.../Python`으로 보여도 venv 파이썬일 수 있습니다(심링크라서 realpath가 같음). ps가 아니라 포트 리스닝으로 판단합니다.

## 7. 다음 단계

1. Brida → Configurations에서 위 값을 확인합니다.
2. `Start server`를 눌러 `Pyro server started correctly`가 뜨는지 봅니다.
3. 처음이라면 `Create default JS files`를 누릅니다.
4. `Attach application` 또는 `Spawn application`으로 후킹을 시작합니다.
