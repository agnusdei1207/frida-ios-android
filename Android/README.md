# Android

안드로이드 앱을 Frida로 attach해서 외부 JavaScript를 주입하는 문서입니다. DIVA(Damn Insecure and Vulnerable App)를 예시로 씁니다. iOS basics와 같은 구조입니다.

탈옥 후 frida-server를 올리고 확인하는 절차는 [basics](basics/README.md)에 정리했습니다. S8 루팅 절차는 [rooting](rooting/s8.md)에 있습니다.

## 준비물

- USB 디버깅을 켜고 USB로 연결한 안드로이드 기기
- 호스트의 frida-tools (frida-ps, frida 명령)
- 기기에서 동작하는 frida 서버 환경. frida-ps -U에 DIVA 프로세스가 보이면 연결 경로가 정상이라는 뜻입니다.
- JSInjector_attach.py, attach.js

## 동작 원리

실행 중인 DIVA 프로세스의 PID를 찾아 Frida로 Attach한 뒤 외부 JavaScript 파일(attach.js)을 주입해 실행합니다. 연결과 주입이 정상이면 콘솔에 Attach Complete가 출력됩니다.

## Python 스크립트 구조

- 메시지 핸들러: 스크립트와 호스트 간 통신을 처리하는 부분을 상단에 둡니다.
- 스크립트 로더: 현재 경로에서 전달받은 JavaScript 파일(attach.js)을 문자열로 읽어 로드합니다. 스크립트를 수정해 교체할 때 Python 코드를 건드리지 않습니다.
- 세션 생성과 주입: 받은 pid를 정수로 변환해 attach 함수에 넘겨 대상 프로세스 세션을 열고, 읽어온 스크립트 문자열을 create_script와 load로 실행합니다.
- 후속 작업: 로드한 스크립트 객체 뒤에 함수 후킹 등 추가 로직을 이어 붙일 수 있게 둡니다.

## 실행 흐름

1. 단말기에서 DIVA 앱을 실행합니다.
2. USB 연결 상태에서 프로세스 목록을 조회해 DIVA 패키지의 PID를 확인합니다. 예: frida-ps -U 출력에서 PID 13600.
3. 스크립트와 PID를 넘겨 실행합니다. 예: `python JSInjector_attach.py --script attach.js --pid 13600`.
4. 터미널에 Attach Complete가 출력되면 코드 주입 성공입니다.

## 확인과 문제 해결

- Attach Complete가 출력되면 Python에서 Frida 세션까지, 스크립트 로드까지, 대상 프로세스 실행까지 경로가 유효하다는 뜻입니다.
- 출력이 안 나오면 순서대로 확인합니다. DIVA가 실행 중인지, PID가 맞는지(앱을 다시 실행하면 PID가 바뀝니다), 기기와 USB가 인식되는지, frida 서버 쪽 버전과 바이너리가 맞는지, attach.js 로드 경로에 오류가 없는지 봅니다.

## 분석 포인트

- Attach는 앱 초기 부팅 루틴을 놓칠 수 있습니다. 특정 화면이나 상태에 도달한 직후 개입해 동적 분석할 때 적합합니다.
- Attach Complete는 주입 경로가 살아 있는지 확인하는 헬스체크이고, 이후 함수 후킹으로 확장됩니다.

## 다음 단계

- attach.js에 후킹을 추가합니다. PID는 앱을 재실행할 때마다 바뀌므로 매 실행마다 다시 확인합니다.
- 본인 기기에서 실습 목적으로만 사용합니다.