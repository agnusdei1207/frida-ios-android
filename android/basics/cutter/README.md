# Cutter 디스어셈블리 읽는 법

이 폴더의 `image.png`는 `libdivajni.so`의 x86_64 함수 `Java_jakhar_aseem_diva_DivaJni_access`다. Cutter는 radare2 GUI다. 설치는 아래 명령으로 한다.

```bash
brew install --cask cutter
```

![Cutter disassembly](image.png)

## Cutter 화면

- Functions: 함수 목록, 이름, 주소.
- Disassembly: 주소, 바이트, 명령어, 주석.
- Strings: 문자열 목록.
- Imports: 외부 함수, JNI 함수.
- Hexdump: 원본 바이트.
- Decompiler: 의사코드. 어셈블리와 대조해서 쓴다.

이 함수를 찾는 방법은 Functions에서 `Java_jakhar_aseem_diva_DivaJni_access`를 검색하거나 주소 `0x4e0`으로 이동하는 것이다.

## 표시 규칙

- `;`로 시작하는 줄은 Cutter 주석이나 인자 설명이다. 명령이 아니라 실행되지 않는다.
- `@`는 문맥에 따라 뜻이 다르다.
  - 인자 주석의 `@ rdi`는 “이 인자는 RDI에 있다”는 위치 표시다.
  - 명령 목록의 `@x000004e0`은 “이 명령의 주소가 0x4e0”이라는 라벨이다.
  - r2 명령의 `@ 0x4e0`은 “그 주소로 잠깐 이동해 명령을 실행하라”는 뜻이다.
- `int64_t`는 64비트 부호 있는 정수다.
- RDI는 Destination Index, RSI는 Source Index, RDX는 Data, RAX는 Accumulator, RCX는 Counter, RSP는 Stack Pointer다. AL은 RAX의 하위 8비트, ZF는 zero flag다.
- `lea`는 Load Effective Address, `mov`는 Move, `xor`는 Exclusive OR, `call`은 Call, `setz`는 Set if Zero, `movzx`는 Move with Zero-Extension, `ret`은 Return이다.
- `repe cmpsb`는 Repeat while Equal, Compare String Bytes다. 같으면 비교를 반복한다.

## 이 함수

`Java_jakhar_aseem_diva_DivaJni_access`는 JNI 환경에서 `DivaJni.access`를 호출할 때 실행되는 네이티브 함수다. 입력 문자열을 UTF-8 C 문자열로 꺼내 `olsdfgad;lh`와 비교하고 1 또는 0을 반환한다. Toast를 직접 띄우지 않고, 호출한 Java 코드가 결과를 보고 표시한다.

### 인자

- `arg1` @ rdi: JNIEnv*, JNI 환경 포인터.
- `arg3` @ rdx: jstring, JNI 문자열 참조.
- `arg_8h` @ stack + 0x8: 이 함수에서는 읽지 않는 스택 값이다.
- RSI의 jobject/thiz도 이 함수에서는 쓰지 않는다. Cutter 이름은 표시일 뿐이므로 본문에서 실제 사용을 확인한다.

### 한 줄씩

1. `0x4e0 lea rsp, qword [rsp-0x08]` — 스택 포인터를 8 줄여 임시 공간을 만든다.
2. `0x4e5 mov rsi, rdx` — RDX의 jstring을 RSI로 옮긴다. JNI 호출의 두 번째 인자 자리다.
3. `0x4e8 mov rax, qword [rdi]` — RDI가 가리키는 주소에서 8바이트를 RAX로 읽는다. JNIEnv의 함수 테이블 포인터를 꺼내는 것으로 보인다.
4. `0x4eb xor edx, edx` — EDX를 0으로 만든다. `GetStringUTFChars`의 isCopy 인자가 0이다.
5. `0x4ed call qword [rax+0x548]` — RAX+0x548에 있는 함수 포인터를 호출한다. JNI 문자열 추출 호출인 `GetStringUTFChars`로 보인다. 반환값은 RAX의 UTF-8 문자열 포인터다.
6. `0x4f3 mov ecx, 0x0b` — RCX를 11로 만든다. 비교할 바이트 수다.
7. `0x4f8 lea rsi, qword [str.olsdfgad_lh]` — RSI에 문자열 0x566의 주소를 넣는다. LEA는 내용을 읽지 않고 주소만 계산한다. 실제 바이트는 `olsdfgad;lh`다.
8. `0x4ff mov rdi, rax` — RDI에 입력 문자열 포인터를 넣는다.
9. `0x502 repe cmpsb` — RSI와 RDI의 바이트를 비교하면서 같으면 RCX가 0이 될 때까지 반복한다. 11바이트가 모두 같으면 ZF=1, 다르면 중단되고 ZF=0이다.
10. `0x504 setz al` — ZF=1이면 AL=1, 아니면 0이다.
11. `0x507 lea rsp, qword [arg_8h]` — 스택 포인터를 원래 위치로 되돌린다.
12. `0x50c movzx eax, al` — AL의 0/1을 EAX로 확장한다.
13. `0x50f ret` — 1이면 일치, 0이면 불일치다.

### 결과

- 1: 입력 문자열이 `olsdfgad;lh`와 11바이트 일치한다.
- 0: 불일치다.
- `Hardcode2Activity.access`가 이 값을 보고 성공/실패 Toast를 띄운다. 이 함수 자체는 UI를 띄우지 않는다.
- Java `HardcodeActivity.access`는 Part 1에서 이 네이티브를 부르지 않고 `"vendorsecretkey"`를 직접 비교한다. 두 경로를 혼동하지 말 것.

## 주의

- `repe cmpsb`는 널 종료를 확인하지 않고 11바이트만 비교한다. 앞 11바이트가 같고 뒤에 더 붙은 입력도 통과할 수 있다.
- `ReleaseStringUTFChars`가 없어 UTF-8 문자열을 해제하지 않는다. 메모리 누수 가능성이 있다.
- 이 이미지는 x86_64다. S7의 arm64에서는 명령어와 레지스터 표기가 달라지지만, 문자열 비교 로직은 같은 개념이다.
- `0x548` 호출은 Cutter가 이름을 못 붙인 간접 호출이다. Imports, Strings, Decompiler로 확인하고, 여기서는 `GetStringUTFChars`로 보인다.

## 연습

1. Cutter에서 Functions 검색으로 `Java_jakhar_aseem_diva_DivaJni_access`를 찾는다.
2. 시그니처와 `;` 인자 주석을 읽는다.
3. 0x4e0부터 0x50f까지 명령별로 레지스터를 추적한다.
4. Strings에서 `olsdfgad;lh`, Hexdump에서 0x566 바이트를 확인한다.
5. Decompiler 결과와 어셈블리를 대조한다.