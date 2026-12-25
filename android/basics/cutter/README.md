# Cutter 디스어셈블리 읽는 법

이 폴더의 `image.png`는 `libdivajni.so`의 x86_64(64비트 x86 아키텍처) 함수 `Java_jakhar_aseem_diva_DivaJni_access`다. Cutter는 radare2의 Graphical User Interface(GUI)다. 설치는 아래 명령으로 한다.

```bash
brew install --cask cutter
```

![Cutter disassembly](image.png)

Cutter 화면에는 Functions(함수 목록), Disassembly(디스어셈블리), Strings(문자열), Imports(외부 함수/Java Native Interface), Hexdump(원본 바이트), Decompiler(의사코드)가 있고, Functions에서 함수 이름을 검색하거나 주소 `0x4e0`으로 이동해 연다.

`;`로 시작하는 줄은 명령이 아니라 Cutter의 주석/인자 설명이다. `@`는 문맥에 따라 다르다: 인자 주석의 `@ rdi`는 RDI(Destination Index)에 있다는 위치 표시, 명령 목록의 `@x000004e0`은 주소가 0x4e0이라는 라벨, r2 명령의 `@ 0x4e0`은 그 주소로 잠깐 이동해 실행하라는 뜻이다.

`Java_jakhar_aseem_diva_DivaJni_access`는 Java Native Interface(JNI) 환경에서 `DivaJni.access`를 호출할 때 실행되는 네이티브 함수다. 입력 문자열을 UTF-8(Unicode Transformation Format-8) C 문자열로 꺼내 `olsdfgad;lh`와 비교해 1 또는 0을 반환한다. Toast(짧은 알림 메시지)를 직접 띄우지 않고, 호출한 Java 코드가 결과를 보고 표시한다.

인자는 `arg1` @ rdi가 JNIEnv*, 즉 JNI 환경 포인터이고, `arg3` @ rdx가 jstring(Java 문자열 참조)이며, `arg_8h` @ stack + 0x8은 이 함수가 읽지 않는 스택 값이다. RSI(Source Index)의 jobject(Java 객체 참조)/thiz(this object)도 이 함수에서는 쓰지 않는다. Cutter 이름은 표시일 뿐이므로 본문에서 실제 사용을 확인한다.

1. `0x4e0 lea rsp, qword [rsp-0x08]` — `lea`(Load Effective Address)는 RSP(Stack Pointer)를 8 줄여 임시 공간을 만든다.
2. `0x4e5 mov rsi, rdx` — `mov`(Move)는 RDX(Data)의 jstring(Java 문자열 참조)을 RSI(Source Index)로 옮긴다. JNI 호출의 두 번째 인자 자리다.
3. `0x4e8 mov rax, qword [rdi]` — `mov`(Move)는 RDI(Destination Index)가 가리키는 주소에서 8바이트를 RAX(Accumulator)로 읽는다. JNIEnv의 함수 테이블 포인터를 꺼내는 것으로 보인다.
4. `0x4eb xor edx, edx` — `xor`(Exclusive OR)는 EDX(RDX의 하위 32비트)를 0으로 만든다. `GetStringUTFChars`의 isCopy 인자가 0이다.
5. `0x4ed call qword [rax+0x548]` — `call`(Call)은 RAX+0x548에 있는 함수 포인터를 호출한다. JNI 문자열 추출 호출인 `GetStringUTFChars`로 보인다. 반환값은 RAX의 UTF-8 문자열 포인터다.
6. `0x4f3 mov ecx, 0x0b` — `mov`(Move)는 RCX(Counter)의 하위 32비트인 ECX를 11로 만든다. 비교할 바이트 수다.
7. `0x4f8 lea rsi, qword [str.olsdfgad_lh]` — RSI(Source Index)에 문자열 0x566의 주소를 넣는다. LEA는 내용을 읽지 않고 주소만 계산한다. 실제 바이트는 `olsdfgad;lh`다.
8. `0x4ff mov rdi, rax` — RDI(Destination Index)에 입력 문자열 포인터를 넣는다.
9. `0x502 repe cmpsb` — `repe cmpsb`(Repeat while Equal, Compare String Bytes)는 RSI와 RDI의 바이트를 비교하면서 같으면 RCX가 0이 될 때까지 반복한다. 11바이트가 모두 같으면 ZF(zero flag)=1, 다르면 중단되고 ZF=0이다.
10. `0x504 setz al` — `setz`(Set if Zero)는 ZF=1이면 AL(RAX의 하위 8비트)=1, 아니면 0이다.
11. `0x507 lea rsp, qword [arg_8h]` — `lea`(Load Effective Address)는 RSP(Stack Pointer)를 원래 위치로 되돌린다.
12. `0x50c movzx eax, al` — `movzx`(Move with Zero-Extension)는 AL의 0/1을 EAX(RAX의 하위 32비트)로 확장한다.
13. `0x50f ret` — `ret`(Return)은 1이면 일치, 0이면 불일치를 반환한다.

1은 입력 문자열이 `olsdfgad;lh`와 11바이트 일치한다는 뜻이고, 0은 불일치다. `Hardcode2Activity.access`가 이 값을 보고 성공/실패 Toast를 띄운다. 이 함수 자체는 화면을 띄우지 않는다. Java `HardcodeActivity.access`는 Part 1에서 이 네이티브를 부르지 않고 `"vendorsecretkey"`를 직접 비교한다. 두 경로를 혼동하지 말 것.

`repe cmpsb`는 널 종료를 확인하지 않고 11바이트만 비교하므로, 앞 11바이트가 같고 뒤에 더 붙은 입력도 통과할 수 있다. `ReleaseStringUTFChars`가 없어 UTF-8 문자열을 해제하지 않으므로 메모리 누수 가능성이 있다. 이 이미지는 x86_64(64비트 x86 아키텍처)이고, S7의 arm64(64비트 ARM 아키텍처)에서는 명령어와 레지스터 표기가 달라지지만 문자열 비교 로직은 같은 개념이다. `0x548` 호출은 Cutter가 이름을 못 붙인 간접 호출이므로 Imports, Strings, Decompiler로 확인하고, 여기서는 `GetStringUTFChars`로 보인다.

연습은 Functions에서 함수를 찾고, 시그니처와 `;` 인자 주석을 읽고, 0x4e0부터 0x50f까지 명령별로 레지스터를 추적하고, Strings에서 `olsdfgad;lh`와 Hexdump에서 0x566 바이트를 확인한 뒤, Decompiler 결과와 어셈블리를 대조하면 된다.