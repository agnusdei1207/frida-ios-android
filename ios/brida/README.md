# Brida 치트시트 (macOS / pipx 기준)

> 목적: Burp → Brida → Frida 연결을 다음에 바로 재현하기 위한 메모.
> 최종 확인일: 2026-12-09 — **Pyro 서버 정상 실행 성공**.

---

## 1. 지금 상태 (성공 기준)

Brida 콘솔에 반드시 이 줄이 떠야 정상:

```
Start Pyro server command: "/Users/pf/Library/Application Support/pipx/venvs/frida-tools/bin/python" -i ".../bridaServicePyro.py" localhost 9999
Pyro server started correctly
```

확인 명령:

```bash
lsof -nP -iTCP:9999 -sTCP:LISTEN
# → Python ... TCP 127.0.0.1:9999 (LISTEN)
```

Brida 화면: `Server status: RUNNING` (초록색).

---

## 2. Brida Configurations 탭 설정값 (복붙용)

| 필드 | 값 |
|---|---|
| **Use virtual env** | ❌ 체크 해제 |
| **Python binary path** | `/Users/pf/Library/Application Support/pipx/venvs/frida-tools/bin/python` |
| Pyro host | `localhost` |
| Pyro port | `9999` |
| **Frida JS files folder** | `/Users/pf/workspace/frida-ios-android/ios/brida` (폴더! 파일 아님) |
| Application ID | `org.test.application` |
| 모드 | Frida Remote (선택됨) |

- JS 폴더에 `brida.js`, `bridaFunctions.js`, `iosDefaultHooks.js`가 없으면 **Create default JS files** 버튼 클릭.
- 설정 바꾼 뒤에는 **Save settings to file** → **Start server**.

> ⚠️ 가장 많이 한 실수: python 경로를 아래 **Frida JS files folder**에 넣고 위 칸은 `/opt/homebrew/bin/python3`으로 두는 것. 모듈 검색은 **Python binary path 하나**로 결정됩니다.

대안 (Use virtual env 체크할 때):
- `Virtual env folder`: `/Users/pf/Library/Application Support/pipx/venvs/frida-tools/`
- Brida가 뒤에 `bin/python`을 자동으로 붙임 (jar 역컴파일로 확인).

---

## 3. 환경 구조 (왜 이 경로인가)

```
brew python3 = /opt/homebrew/bin/python3  (Python 3.15.2, 엔진/공용 창고)
   └─ pipx가 이 엔진으로 venv 생성: ~/Library/Application Support/pipx/venvs/frida-tools/
        ├─ frida        17.31.0
        ├─ frida-tools  14.13.2
        └─ Pyro4         4.82   (pipx inject로 추가됨)
```

- 두 파이썬의 **실행 바이너리는 동일** (`python3.15` 심링크).
- 다른 건 `site-packages` 뿐:
  - brew: `/opt/homebrew/lib/python3.15/site-packages` → frida 없음
  - venv: `~/Library/Application Support/pipx/venvs/frida-tools/lib/python3.15/site-packages` → frida + Pyro4 있음
- `pyvenv.cfg`: `include-system-site-packages = false` → 서로 격리.

확인:

```bash
"/Users/pf/Library/Application Support/pipx/venvs/frida-tools/bin/python" \
  -c "import frida, Pyro4; print(frida.__version__, Pyro4.__version__)"
# → 17.31.0 4.82

/opt/homebrew/bin/python3 -c "import frida"   # ModuleNotFoundError (정상)
```

> brew JDK `openjdk@25`가 설치돼 있지만 keg-only라 PATH에 없음. jar 뜯을 때만:
> `/opt/homebrew/opt/openjdk@25/bin/javap -c -p -classpath <tmp> burp.BurpExtender`

---

## 4. 트러블슈팅 이력 (에러 → 원인 → 조치)

| 에러 | 원인 | 조치 |
|---|---|---|
| `Cannot run program "/usr/bin/python": Exec failed, error: 2` | macOS에 `/usr/bin/python` 없음 | Python binary path 변경 |
| `ModuleNotFoundError: No module named 'frida'` (homebrew python3) | frida는 venv에만 설치됨 | venv python 경로로 변경 |
| 위 에러가 계속됨 | 경로를 **Frida JS files folder**에 넣음 | **Python binary path**에 넣기 |
| `FileNotFoundError: [Errno 2] No such file or directory (os.getcwd() / Path.cwd())` | CWD(현재 작업 디렉터리)가 삭제된 상태에서 pip/pipx가 시작 시 `getcwd()` 호출 | `cd ~` 후 실행 |
| `pyro4 is already installed ... Not modifying` | 이미 주입됨 (정상) | 아무 것도 안 함 |

### CWD란?
**Current Working Directory = 현재 작업 디렉터리.** 모든 프로세스가 갖고 있고, 상대경로의 기준점입니다. 셸이 어떤 폴더에 들어간 상태에서 그 폴더가 삭제되면 `pwd`는 예전 경로를 보여주지만 `os.getcwd()`는 에러 2를 던집니다. `cd ~`는 폴더를 살리는 게 아니라 **존재하는 곳으로 이동**하는 것.

---

## 5. pipx 유지보수

```bash
cd ~
/opt/homebrew/bin/pipx list
/opt/homebrew/bin/pipx inject frida-tools Pyro4          # 이미 설치됨
/opt/homebrew/bin/pipx upgrade --include-injected frida-tools  # Pyro4 유지하면서 업그레이드
```

`--include-injected` 없이 upgrade 하면 주입한 Pyro4가 빠질 수 있음.

`~/.local/bin/frida*`들은 venv 실행 파일로 가는 심링크라, 그냥 `frida-ps` 치면 이미 pipx venv가 실행됩니다.

---

## 6. 좀비 프로세스 (필요할 때만)

실패한 시도들이 `-i` 옵션 때문에 에러 후에도 인터프리티브 셸로 남습니다. PID는 매번 바뀌니 **고정 숫자 쓰지 말고** 다시 조회:

```bash
pgrep -f bridaServicePyro.py
lsof -t -iTCP:9999 -sTCP:LISTEN        # 진짜 서버 PID

KEEP=$(lsof -t -iTCP:9999 -sTCP:LISTEN)
for p in $(pgrep -f bridaServicePyro.py); do
  [ "$p" != "$KEEP" ] && kill "$p"
done
```

`ps`에 `/opt/homebrew/Cellar/.../Python`으로 보여도 venv 파이썬일 수 있음(심링크라 realpath가 같음). **ps가 아니라 포트 리스닝으로 판단.**

---

## 7. 다음 단계

1. Brida → Configurations 값 확인 (위 표)
2. Start server → `Pyro server started correctly`
3. `Create default JS files` (처음일 때)
4. `Attach application` 또는 `Spawn application` → 후킹 시작
