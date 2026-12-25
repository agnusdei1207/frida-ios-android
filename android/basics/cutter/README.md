# Cutter 디스어셈블리 토큰별 설명

## 1. 이 코드가 무엇인가

`Java_jakhar_aseem_diva_DivaJni_access`는 JNI(Java Native Interface)에서 Java 클래스의 native 메서드를 호출할 때 실행되는 네이티브 함수다. JNI는 Java와 네이티브 코드가 호출되는 경계다. 함수 이름의 `Java_`는 JNI export 규칙이고, `jakhar_aseem_diva_DivaJni_access`는 패키지 `jakhar.aseem.diva`, 클래스 `DivaJni`, 메서드 `access`를 점으로 쓴 것을 밑줄로 바꾼 것이다. 그래서 Java의 `DivaJni.access`가 이 네이티브 함수를 부른다.

실제 Java 선언은 `public native int access(String str);`이고, JNI 호출 규약에서는 `JNIEnv*`(JNI 환경 포인터), `jobject thiz`(this 객체), `jstring str`(Java 문자열 참조)가 온다. 이 함수는 그중 `JNIEnv*`와 `jstring`을 쓰고 `thiz`는 쓰지 않는다.

Cutter가 보여 주는 `int64_t arg1, int64_t arg3, int64_t arg_8h`는 Java 선언이 아니라 디스어셈블러가 만든 기계 수준 인자 표시다. `int64_t`는 64비트 부호 있는 정수다. `arg1`은 첫 번째 JNI 인자(JNIEnv*), `arg3`은 세 번째 JNI 인자(jstring)를 가리키고, `arg_8h`는 스택 +8 위치의 Cutter 표시다. 두 번째 JNI 인자 `thiz`는 이 함수가 읽지 않아서 본문에서 확인하지 않는다. Cutter 이름만 보고 Java 인자와 혼동하면 안 된다.

## 2. 주어진 코드

```text
Java_jakhar_aseem_diva_DivaJni_access(int64_t arg1, int64_t arg3, int64_t arg_8h);
; arg int64_t arg1 @ rdi
; arg int64_t arg3 @ rdx
; arg int64_t arg_8h @ stack + 0x8
0x000004e0      lea     rsp, qword [rsp-0x08]
0x000004e5      mov     rsi, rdx   ; arg3
0x000004e8      mov     rax, qword [rdi] ; arg1
0x000004eb      xor     edx, edx
0x000004ed      call    qword [rax+fcn.00000548] ; 0x548
0x000004f3      mov     ecx, 0x0b  ; 0xb
0x000004f8      lea     rsi, qword [str.olsdfgad_lh] ; section..rodata
                                   ; 0x566
0x000004ff      mov     rdi, rax
0x00000502      repe    cmpsb
0x00000504      setz    al
0x00000507      lea     rsp, qword [arg_8h]
0x0000050c      movzx   eax, al
0x0000050f      ret
```

`;`로 시작하는 줄은 명령어가 아니라 Cutter 주석/인자 설명이다. `@`는 문맥에 따라 다르다. 인자 주석의 `@ rdi`는 “이 인자는 RDI에 있다”는 위치 표시이고, 명령 목록의 `@x000004e0`은 “이 명령의 주소가 0x4e0”이라는 라벨이며, r2 명령의 `@ 0x4e0`은 “그 주소로 잠깐 이동해 실행하라”는 뜻이다. 같은 기호라도 위치에 따라 의미가 다르다.

`qword`는 quad word(쿼드 워드), 즉 8바이트/64비트다. x86-64에서 포인터와 64비트 값은 8바이트다. `byte`는 1바이트, `word`는 2바이트, `dword`는 4바이트, `qword`는 8바이트다. 그래서 `mov rax, qword [rdi]`는 RDI가 가리키는 주소에서 8바이트를 읽어 RAX에 넣는다. `call qword [rax+0x548]`은 RAX+0x548 주소에서 8바이트 함수 포인터를 읽어 그 주소로 호출한다. `lea`는 주소를 계산하므로 `qword`는 64비트 주소 계산에 쓰인다.

## 3. 토큰별 설명

1. `0x000004e0 lea rsp, qword [rsp-0x08]`
   - `0x000004e0`: 이 명령의 주소다.
   - `lea`: Load Effective Address(유효 주소 로드). 메모리의 값을 읽는 것이 아니라 주소를 계산한다.
   - `rsp`: RSP(Stack Pointer, 스택 포인터). 현재 스택 위치를 담는 64비트 레지스터다.
   - `qword`: 8바이트/64비트 주소 계산.
   - `[rsp-0x08]`: RSP에서 8을 뺀 주소. `0x08`은 16진수 8이다.
   - 결과: RSP = RSP - 8. 스택 포인터를 8 줄여 임시 공간을 만든다. 값을 push하는 명령이 아니라 RSP만 이동한다.

2. `0x000004e5 mov rsi, rdx`
   - `mov`: Move(복사/이동). 목적지에 목적지의 값을 넣고, 원본은 남는다.
   - `rsi`: RSI(Source Index, 소스 인덱스). 64비트 레지스터.
   - `rdx`: RDX(Data, 데이터). 64비트 레지스터.
   - 여기서 RDX는 `arg3`/jstring(Java 문자열 참조)이고, RSI에 그 값을 복사한다. JNI 호출에서 두 번째 인자 자리로 쓰려는 것이다.

3. `0x000004e8 mov rax, qword [rdi]`
   - `mov`: Move/복사.
   - `rax`: RAX(Accumulator, 누산기). 64비트 레지스터.
   - `qword [rdi]`: RDI가 가리키는 주소에서 8바이트를 읽는다. `[...]`는 메모리 참조다.
   - `rdi`: RDI(Destination Index, 목적지 인덱스). 64비트 레지스터.
   - RDI는 JNIEnv*(JNI 환경 포인터)다. JNIEnv 구조체의 첫 8바이트는 JNI 함수 테이블 포인터이므로, 이 명령은 함수 테이블 포인터를 RAX로 꺼낸다.

4. `0x000004eb xor edx, edx`
   - `xor`: Exclusive OR(배타적 논리합).
   - `edx`: RDX의 하위 32비트.
   - 같은 값끼리 XOR하면 0이 된다. 결과는 EDX=0, 즉 RDX의 하위 32비트가 0이다.
   - 이 값은 JNI `GetStringUTFChars`의 `isCopy` 인자에 들어간다. `isCopy`는 복사 여부를 알려주는 포인터이고, 0은 NULL이다. 즉 “복사 여부를 알려주지 않아도 된다”는 뜻이다.

5. `0x000004ed call qword [rax+fcn.00000548]`
   - `call`: Call(호출).
   - `qword`: 8바이트 함수 포인터를 읽는다.
   - `[rax+fcn.00000548]`: RAX + 0x548 주소에서 8바이트를 읽는다. `fcn.00000548`은 Cutter가 0x548에 붙인 함수 라벨/이름이고, 실제 계산에서는 0x548 오프셋이다. 이 명령은 “0x548 함수를 직접 호출”하는 것이 아니라, JNI 함수 테이블의 0x548 위치에 있는 함수 포인터를 읽어 호출한다.
   - RAX에는 3번에서 읽은 JNI 함수 테이블 포인터가 들어 있다. 0x548 오프셋은 `GetStringUTFChars`의 위치다.
   - 호출 인자는 이미 RDI=JNIEnv*, RSI=jstring, RDX=0으로 준비돼 있다. `GetStringUTFChars`는 Java 문자열을 UTF-8 C 문자열로 바꿔 주고, 반환값은 RAX의 문자열 포인터다.

6. `0x000004f3 mov ecx, 0x0b`
   - `mov`: Move/복사.
   - `ecx`: RCX(Counter, 카운터)의 하위 32비트.
   - `0x0b`: 16진수 11. 10진수로 11이다.
   - 비교할 바이트 수를 11로 만든다. `olsdfgad;lh`는 11글자다.

7. `0x000004f8 lea rsi, qword [str.olsdfgad_lh]`
   - `lea`: Load Effective Address(유효 주소 로드).
   - `rsi`: RSI(Source Index).
   - `qword [str.olsdfgad_lh]`: Cutter가 붙인 문자열 라벨의 주소를 계산한다.
   - `str.olsdfgad_lh`는 0x566의 문자열 라벨이다. `section..rodata`는 그 문자열이 읽기 전용 데이터 섹션(`.rodata`)에 있다는 뜻이고, `0x566`은 실제 주소다.
   - 실제 바이트는 `olsdfgad;lh`다. Cutter 라벨은 `_`를 쓰지만 실제 문자열에는 `;`가 있다. LEA는 문자열을 읽지 않고 주소만 RSI에 넣는다.

8. `0x000004ff mov rdi, rax`
   - `mov`: Move/복사.
   - `rdi`: RDI(Destination Index).
   - `rax`: RAX(Accumulator).
   - RAX에는 5번에서 얻은 입력 문자열의 UTF-8 포인터가 들어 있다. 이것을 RDI로 옮겨 비교의 입력 쪽으로 준비한다.

9. `0x00000502 repe cmpsb`
   - `repe`: Repeat while Equal(같으면 반복). ZF=1이고 RCX가 0이 아니면 반복한다.
   - `cmpsb`: Compare String Bytes(문자열 바이트 비교). RSI가 가리키는 바이트와 RDI가 가리키는 바이트를 비교하고 플래그를 갱신한다.
   - RCX=11이므로 11바이트를 비교한다. 모두 같으면 루프가 끝나고 ZF=1, 다르면 중단되고 ZF=0이다. 널 종료 문자는 비교하지 않는다.

10. `0x00000504 setz al`
    - `setz`: Set if Zero(0이면 설정).
    - `al`: RAX의 하위 8비트.
    - ZF=1이면 AL=1, 아니면 AL=0이 된다.

11. `0x00000507 lea rsp, qword [arg_8h]`
    - `lea`: Load Effective Address.
    - `rsp`: RSP(Stack Pointer).
    - `arg_8h`: Cutter가 붙인 스택 슬롯 이름이다. 이 시점 RSP 기준 +8 주소다.
    - 함수 진입 때 RSP는 반환 주소를 가리켰고, 앞에서 RSP를 8 줄였으므로 현재 RSP+8은 원래 반환 주소 자리다. 이 명령은 RSP를 그 자리로 되돌려 원래 스택 위치로 복원한다. `arg_8h`는 이 함수에서 데이터 인자가 아니라 스택 복원용 슬롯이다.

12. `0x0000050c movzx eax, al`
    - `movzx`: Move with Zero-Extension(제로 확장 이동).
    - `eax`: RAX의 하위 32비트.
    - `al`: RAX의 하위 8비트.
    - AL의 0/1을 EAX로 확장하면서 위쪽 비트를 0으로 만든다. 반환값을 정확히 0 또는 1로 만든다.

13. `0x0000050f ret`
    - `ret`: Return(반환).
    - 스택에서 반환 주소를 꺼내 호출한 곳으로 돌아간다. 그래서 11번에서 RSP를 먼저 복원해야 한다.

## 4. 조합

함수는 이렇게 흐른다.
1. RSP를 8 줄인다.
2. jstring을 RSI로 옮긴다.
3. JNIEnv에서 JNI 함수 테이블 포인터를 RAX로 읽는다.
4. RDX를 0으로 만들어 `isCopy` 인자를 0으로 한다.
5. JNI 함수 테이블의 0x548 오프셋, 즉 `GetStringUTFChars`를 호출한다. RAX에 UTF-8 문자열 포인터가 온다.
6. RCX=11로 비교 길이를 정한다.
7. RSI에 `olsdfgad;lh`의 주소, RDI에 입력 문자열 포인터를 넣는다.
8. `repe cmpsb`로 11바이트를 비교한다.
9. 모두 같으면 ZF=1이므로 AL=1, 아니면 AL=0이다.
10. RSP를 복원하고, AL을 EAX로 제로 확장한 뒤 반환한다.

반환값 1은 `olsdfgad;lh`와 11바이트 일치, 0은 불일치다. `Hardcode2Activity.access`가 이 값을 보고 성공/실패 Toast를 띄운다. 이 함수 자체는 Toast를 띄우지 않는다.

Java `HardcodeActivity.access`는 Part 1에서 이 네이티브를 부르지 않고 `"vendorsecretkey"`를 직접 비교한다. 이 함수는 Part 2의 `DivaJni.access` 쪽이다. 두 경로를 혼동하지 말 것.

## 5. 헷갈리기 쉬운 점

- Cutter의 `int64_t arg1, arg3, arg_8h`는 Java 선언이 아니다. JNI의 실제 인자는 `JNIEnv*`, `jobject thiz`, `jstring`이다. 이 함수는 첫 번째와 세 번째를 쓰고 `thiz`는 쓰지 않는다. `arg_8h`는 JNI 인자가 아니라 스택 슬롯 표시다.
- `fcn.00000548`은 호출 대상이 아니라 RAX+0x548 오프셋에 붙은 Cutter 라벨이다. 실제로는 `[rax+0x548]`에서 8바이트 함수 포인터를 읽어 호출한다.
- `qword`는 8바이트/64비트다. `mov`는 레지스터 복사, `mov`의 `[...]`는 메모리 읽기, `lea`는 주소 계산이다.
- `repe cmpsb`는 널 종료를 확인하지 않고 11바이트만 비교한다. 앞 11바이트가 같고 뒤에 더 붙은 입력도 통과할 수 있다.
- `ReleaseStringUTFChars`가 없어 UTF-8 문자열을 해제하지 않는다. 메모리 누수 가능성이 있다.
- 이 이미지는 x86_64(64비트 x86 아키텍처)다. S7의 arm64(64비트 ARM 아키텍처)에서는 명령어와 레지스터 표기가 달라지지만 문자열 비교 로직은 같은 개념이다.