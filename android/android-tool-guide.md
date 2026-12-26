# Android 도구 가이드

APK를 다루는 도구는 이름이 비슷해 보여도 서로 다른 계층을 본다. 먼저 APK 안에 무엇이 들어 있는지 계층으로 나누고, 각 도구가 어느 계층을 읽고 어느 계층을 고칠 수 있는지 구분해야 헷갈리지 않는다.

학습 시간이 한정되어 있으므로 이 문서는 실제로 쓰는 도구만 다룬다. 다루는 도구는 JADX, Apktool(+Smali), apksigner, Ghidra, Cutter, Frida다. 다른 유료 디스어셈블러나 서명 도구는 나중에 필요하면 고려한다.

## 1. APK의 계층

```text
APK (ZIP 컨테이너)
├─ classes*.dex              Java/Kotlin 코드 계층. DEX(Dalvik Executable) 바이트코드
├─ AndroidManifest.xml       리소스/매니페스트 계층. 바이너리 AXML
├─ resources.arsc, res/      리소스 계층
├─ lib/<abi>/*.so            네이티브 계층. ELF(Executable and Linkable Format) 기계어
└─ META-INF/                 서명 계층
```

계층별 담당 도구는 이렇게 나뉜다.

- Java/Kotlin 코드 계층(`classes*.dex`, Smali): JADX는 읽기, Apktool은 Smali로 풀고 재조립.
- 리소스/매니페스트 계층: Apktool이 디코드·재조립, JADX는 읽기.
- 네이티브 계층(`lib/<abi>/*.so`, ELF 기계어): Ghidra를 주력으로, Cutter를 보조로 쓴다.
- 서명 계층: `apksigner`로 재서명.
- 실행 중 변경: Frida가 Java 계층과 네이티브 계층 모두 후킹.

중요한 구분:

- Smali는 DEX 계층의 텍스트 표현이다. `.so`는 ELF 기계어 계층이다. 두 계층은 다른 도구로 다룬다.
- Java/Smali 코드를 고치고 다시 빌드하는 데는 JADX와 Apktool이면 충분하다. 서명/설치에는 apksigner 등이 추가로 필요하다.
- `.so` 정적 분석은 Ghidra와 Cutter로 한다. 둘 다 무료다.

## 2. 도구별 역할과 범위

JADX:

- 담당 계층: DEX, 리소스, 매니페스트를 읽기 위한 뷰어.
- 하는 일: `classes*.dex`를 Java 코드 형태로 디컴파일해 보여 주고, Java와 Smali 탭을 전환할 수 있다. 문자열·클래스·메서드 검색으로 고칠 위치를 찾는 데 쓴다.
- 못 하는 일: 디컴파일 결과를 APK로 다시 빌드하지 않는다. `.so` 내부 기계어를 분해하지 않는다.
- 결과물: Java/Smali 보기용 텍스트. 실행 가능한 APK가 아니다.

Apktool:

- 담당 계층: 리소스/매니페스트 계층과 DEX/Smali 계층.
- 하는 일: APK를 풀어 바이너리 XML과 리소스를 원본에 가까운 파일로 복원하고, `classes*.dex`를 `.smali` 파일로 디스어셈블한다. 수정한 Smali와 리소스를 다시 DEX와 APK로 재조립한다.
- 못 하는 일: Java 수준으로 디컴파일하지 않는다. `.so` 내부 로직을 분해하거나 수정하지 않는다. `lib/`의 `.so`는 그대로 복사해 다시 넣는다.
- 결과물: 디코드된 폴더, 재조립한 미서명 APK.

Smali와 baksmali/smali:

- 담당 계층: DEX 바이트코드 계층.
- Smali는 DEX 바이트코드를 사람이 읽고 고칠 수 있게 텍스트로 표현한 형식이다. Java가 아니라 레지스터 기반 명령어를 쓴다.
- `baksmali`는 DEX를 Smali로 디스어셈블하고, `smali`는 Smali를 다시 DEX로 어셈블한다. Apktool이 내부에서 이 일을 대신하므로 보통은 Apktool만 쓴다.

apksigner:

- 담당 계층: APK 서명.
- Apktool로 재조립한 APK는 원본 서명이 없거나 서명이 깨진 상태다. `apksigner`로 다시 서명해야 기기에 설치된다.
- 코드나 리소스를 분석하거나 수정하지 않는다.

Ghidra:

- 담당 계층: 네이티브 계층(`lib/<abi>/*.so`, ELF).
- 하는 일: ELF 헤더·섹션·함수를 읽고, ARM/ARM64/x86 기계어를 디스어셈블하고 디컴파일하며, 분기나 값을 패치한다.
- 못 하는 일: DEX를 원본 Java/Smali로 복원하지는 않는다. APK 리소스를 디코드하지 않는다.

Cutter:

- 담당 계층: Ghidra와 같은 네이티브 계층.
- 하는 일: Rizin 기반 GUI로 `.so`의 함수, 문자열, export, 디스어셈블리와 그래프를 빠르게 훑는다. Ghidra 디컴파일러 플러그인을 함께 쓸 수 있다.
- Ghidra보다 가볍고 빠르게 여는 대신, 긴 디컴파일과 자동 분석은 Ghidra가 편하다.

Frida:

- 담당 계층: 실행 중 프로세스의 Java 메서드와 네이티브 export/주소.
- APK를 수정하지 않고 attach/spawn으로 후킹해 인자와 반환 값을 보거나 바꾼다.
- 정적 분석 도구가 아니라 동적 후킹 도구다.

## 3. APK가 만들어지는 과정

1. Java/Kotlin 소스를 컴파일한다.
   - Java는 `javac`, Kotlin은 `kotlinc`로 JVM 바이트코드인 `.class`를 만든다.
   - 디버그 빌드는 원본 메서드 이름과 줄 번호가 일부 남을 수 있다.

2. JVM 바이트코드를 DEX로 변환한다.
   - D8 또는 R8이 `.class`를 DEX(`classes.dex`)로 바꾼다.
   - DEX는 Android Runtime(ART)이 읽는 레지스터 기반 바이트코드다. JVM 바이트코드와 형식이 다르다.
   - 메서드 수가 64K를 넘으면 `classes2.dex`, `classes3.dex`처럼 여러 DEX로 나뉜다.

3. 리소스를 컴파일한다.
   - AAPT2가 `res/`의 레이아웃, 문자열, 이미지, 테마를 컴파일한다.
   - `AndroidManifest.xml`과 리소스는 바이너리 XML과 `resources.arsc`(리소스 테이블)로 변환된다.

4. 네이티브 라이브러리를 넣는다.
   - C/C++/Rust/Go 등으로 만든 `.so`를 CPU 아키텍처별 폴더 `lib/arm64-v8a/`, `lib/armeabi-v7a/`, `lib/x86_64/` 등에 넣는다.
   - Android NDK(Native Development Kit) clang이 소스를 ELF(Executable and Linkable Format) 공유 라이브러리로 빌드한다.
   - 이 단계는 Java/Smali 빌드와 별개다. 그래서 `.so`는 Java 코드와 다른 도구로 다룬다.

5. 패키징한다.
   - DEX, 컴파일된 리소스, `AndroidManifest.xml`, `lib/*.so`, `META-INF/` 등을 ZIP 형식으로 묶어 APK를 만든다. APK는 확장자가 `.apk`인 ZIP이다.

6. 정렬과 서명을 한다.
   - `zipalign`으로 압축하지 않은 항목의 정렬을 맞춘다.
   - `apksigner`로 v1(JAR), v2, v3 등 서명 스킴을 붙인다.
   - 서명이 없으면 설치되지 않는다. 같은 패키지가 이미 원본 서명으로 설치돼 있으면 서명이 다른 APK는 덮어설치할 수 없다.

## 4. APK를 해체하는 과정

APK를 `unzip`으로 풀어 구조를 확인한다.

```bash
unzip -l /path/to/app.apk
```

JADX로 코드 읽기:

```bash
jadx-gui /path/to/app.apk
```

- `classes*.dex`를 Java 형태로 보여 준다.
- Java와 Smali 탭을 전환할 수 있다.
- 리소스와 매니페스트도 읽을 수 있다.
- 디컴파일 결과는 원본 Java 그대로가 아니다. 난독화, 인라인, 예외 처리, 최적화 때문에 일부 코드는 읽기 어렵게 나오거나 깨질 수 있다.

Apktool로 풀기:

```bash
apktool d /path/to/app.apk -o /path/to/app-out
```

- `AndroidManifest.xml`: 바이너리 AXML을 사람이 읽는 XML로 복원한다.
- `res/`: 컴파일된 리소스를 원본에 가까운 파일로 복원한다.
- `smali/`, `smali_classes2/` 등: `classes*.dex`를 Smali로 디스어셈블한다.
- `lib/`: `.so`는 그대로 복사된다. 내부는 건드리지 않는다.
- 일부 앱은 리소스 구조나 AAPT2 기능 때문에 디코드/재조립이 완전하지 않을 수 있다.

다시 묶기:

```bash
apktool b /path/to/app-out -o /path/to/app-patched.apk
```

Apktool은 Smali를 DEX로 어셈블하고 리소스를 다시 컴파일해 ZIP으로 묶는다. 이 단계에서는 서명하지 않는다.

## 5. Smali 수준에서 보는 법

Smali는 DEX 바이트코드의 텍스트 표현이다. Java처럼 if/for 문을 쓰는 언어가 아니라 레지스터와 명령어를 직접 쓰는 어셈블리 계열이다.

```smali
.method public static access(Ljava/lang/String;)I
    .locals 1
    const/4 v0, 0x0
    return v0
.end method
```

- `.locals`, `.registers`로 레지스터 수를 정한다.
- `v0`, `p0` 같은 레지스터 이름을 쓴다.
- 메서드 시그니처는 `(Ljava/lang/String;)I`처럼 타입을 축약해 적는다.
- Java에서 찾은 메서드나 문자열 위치를 JADX의 Smali 탭, 또는 Apktool로 푼 `.smali` 파일에서 찾아 고친다.
- Smali는 Java보다 읽기 어렵지만 디컴파일 오류 없이 실제 바이트코드를 그대로 보여 준다는 장점이 있다.

## 6. 실전 순서: Java/Smali 계층을 고칠 때

1. JADX로 어디를 고칠지 찾는다.

   ```bash
   jadx-gui /path/to/app.apk
   ```

2. Apktool로 APK를 푼다.

   ```bash
   apktool d /path/to/app.apk -o /path/to/app-out
   ```

3. 해당 Smali 파일을 수정한다. 이 단계에는 Ghidra나 Cutter가 필요 없다.

4. Apktool로 다시 묶는다.

   ```bash
   apktool b /path/to/app-out -o /path/to/app-patched.apk
   ```

5. `apksigner`로 서명한다.

   ```bash
   apksigner sign --ks ~/.android/debug.keystore --ks-key-alias androiddebugkey /path/to/app-patched.apk
   ```

6. 서명을 확인하고 설치한다.

   ```bash
   apksigner verify --verbose /path/to/app-patched.apk
   adb install -r /path/to/app-patched.apk
   ```

   정렬이 필요하면 서명 전에 `zipalign -p -f 4 /path/to/app-patched.apk /path/to/app-aligned.apk`를 실행하고 정렬된 파일에 서명한다.

주의할 점:

- 재서명하면 원본과 서명이 달라진다. 서명 검증, 무결성 검사, SafetyNet/Play Integrity 같은 방어가 있으면 패치본이 실행되지 않거나 기능이 막힐 수 있다.
- 디버그 키로 서명한 APK는 기존 앱과 서명이 다르므로 같은 패키지를 덮어 설치하려면 기존 앱을 제거해야 할 수 있다. 앱 데이터도 함께 지워질 수 있다.
- 개인 테스트 기기와 승인된 범위에서만 사용한다.

## 7. .so란 무엇이고 왜 따로 보나

ELF(Executable and Linkable Format)는 실행 파일, 오브젝트 코드, 공유 라이브러리 등을 담는 표준 바이너리 파일 형식이다. 안드로이드의 `.so` 네이티브 라이브러리는 ELF 공유 라이브러리이고, 헤더/섹션/심볼/재배치 정보 같은 구조로 이뤄진다. Linux의 ELF 공유 라이브러리와 같은 형식이며, CPU가 직접 실행하는 기계어가 들어 있다.

- Java/Kotlin 코드는 DEX 바이트코드로 ART가 해석하거나 JIT(Just-In-Time)/AOT(Ahead-Of-Time) 컴파일해 실행한다.
- `.so`는 ARM64, ARM32, x86_64 같은 CPU 아키텍처별 기계어와 ELF 헤더, 섹션, 심볼 테이블, 재배치 정보로 이루어진다.
- C/C++로 작성한 코어 로직, 암호화, 게임 엔진, 라이선스 검증, JNI 브리지가 `.so`에 있는 경우가 많다.
- APK에는 같은 코드를 여러 ABI(Application Binary Interface)로 넣어 두기도 한다. 기기는 자기 아키텍처에 맞는 폴더의 `.so`를 `dlopen`으로 로드한다.

Java에서 `public native int access(String str);`처럼 선언한 `native` 메서드는 JNI(Java Native Interface)를 통해 `.so`의 함수를 부른다. JNI export 이름은 패키지/클래스/메서드를 밑줄로 이어 붙인다. 예를 들어 `jakhar.aseem.diva.DivaJni.access`는 `Java_jakhar_aseem_diva_DivaJni_access`가 된다.

그래서 Java/Smali 도구로는 `.so` 내부를 고칠 수 없다.

- JADX: DEX를 Java로 보여 주지만 ELF 기계어는 디컴파일하지 않는다.
- Apktool: `.so`를 수정 가능한 텍스트로 풀지 않고 그대로 복사한다. Smali를 고쳐도 `.so` 안의 검증 로직은 바뀌지 않는다.
- `.so`를 바꾸려면 ELF를 아는 도구로 함수와 분기를 찾아 패치하거나, 원본 소스가 있으면 NDK로 다시 빌드해 APK에 교체하고 재서명해야 한다.
- 원본 `.so`는 심볼이 strip되어 함수 이름이 사라진 경우가 많고, ARM64 명령어와 레지스터 규약을 읽어야 한다. 그래서 Java/Smali 분석과 다른 도구와 지식이 필요하다.

## 8. .so를 다루는 도구: Ghidra와 Cutter

Ghidra와 Cutter는 모두 ELF `.so`를 열어 디스어셈블하고, 가능하면 C 비슷한 의사코드로 디컴파일하며, 함수 호출 그래프와 문자열을 추적하는 같은 계층의 무료 도구다.

Ghidra를 주력으로 쓰는 이유:

- 내장 디컴파일러가 강하고 안정적이다.
- ELF, PE, Mach-O, DEX 등 여러 형식과 ARM, ARM64, x86, MIPS 등 여러 아키텍처를 지원한다.
- Java/Python 스크립트와 헤드리스 실행으로 자동화할 수 있다.
- 정적 분석을 오래 붙잡고 볼 때 편하다.

Cutter를 보조로 쓰는 이유:

- Rizin 기반 GUI에서 실행이 가볍고 여는 속도가 빠르다.
- 함수 목록, 문자열, export, 그래프와 디스어셈블리를 빠르게 훑기 좋다.
- Ghidra 디컴파일러 플러그인을 함께 쓸 수 있다.
- 이 저장소의 `cutter/` 문서가 Cutter로 파일을 읽는 예시다.

둘은 상위호환 관계가 아니다. 같은 `.so` 계층을 다루고 기본 기능은 겹치지만, Ghidra는 긴 디컴파일과 자동 분석에, Cutter는 빠른 확인에 강하다. 보통 Ghidra로 의사코드를 읽고 Cutter로 빠르게 교차 확인한다.

동적 분석은 Frida로 네이티브 export나 주소를 후킹해 호출 값과 반환 값을 바로 보는 방법도 있다. 정적 분석이 어려운 난독화 코드에서는 이쪽이 더 빠를 수 있다.

다른 유료 디스어셈블러나 서명 도구는 나중에 필요하면 고려한다.

## 9. 보는 방식: 디스어셈블리와 디컴파일

같은 파일을 열어도 도구와 보기 방식에 따라 화면이 크게 다르다. Ghidra와 Cutter의 화면 차이는 파일이 다른 것이 아니라, 디스어셈블러·디컴파일러 구현과 함수 시그니처 추론 방식이 다르기 때문이다.

### 두 가지 보기

디스어셈블리 보기:

- 실제 기계어 명령과 바이트를 그대로 보여 준다.
- Cutter의 Disassembly, Ghidra의 Listing이 해당한다.
- 장점: 실제 명령과 주소가 정확하다. 패치할 위치, 분기 조건, 레지스터 값을 확인할 때 좋다.
- 단점: 함수가 길면 전체 흐름을 머리로 조립하기 어렵다.

디컴파일 보기:

- 기계어나 바이트코드를 C나 Java에 가까운 의사코드로 재구성해 보여 준다.
- Ghidra Decompiler, Cutter의 디컴파일러 플러그인이 여기에 해당하고, JADX의 Java 뷰는 DEX(Dalvik Executable) 바이트코드를 Java로 재구성한 별도 계층이다.
- 장점: 전체 로직과 데이터 흐름을 빠르게 읽기 좋다.
- 단점: 완벽한 복원이 아니다. 타입, 변수 이름, 루프 구조는 도구가 추측한 것이고, 문자열 명령(`repe cmpsb`)이나 난독화 코드에서는 어색하게 나올 수 있다.

### 보통 쓰는 순서

1. 디컴파일 보기로 함수가 무슨 일을 하는지 훑는다.
2. 의사코드가 이상하거나 분기 조건이 헷갈리면 디스어셈블리 보기로 내려가 실제 명령을 확인한다.
3. Ghidra에서 함수 시그니처, 인자 타입, 변수 이름을 정리하면 디컴파일 결과가 깔끔해진다.
4. 호출 그래프와 Xref(참조)로 caller/callee를 따라간다.
5. 패치할 때는 디스어셈블리나 Hex 뷰에서 정확한 바이트를 수정한다.

### 보통 어떤 보기가 편한가

- 함수가 짧고 명령이 단순하면 디스어셈블리만 봐도 빠르다.
- 함수가 길거나 검증 로직, 암호화, 상태 머신처럼 흐름이 복잡하면 디컴파일 보기가 먼저 편하다.
- JADX도 같은 원리다. Java 뷰로 흐름을 읽다가 실제 DEX 명령이나 패치 위치가 필요하면 Smali 탭을 본다.
- Ghidra에서 Decompiler로 먼저 읽고, 정확한 명령이나 패치 지점은 Listing으로 확인하는 방식을 기본으로 한다.

### 도구별 보기

- Cutter: Disassembly, Graph, Decompiler 플러그인.
- Ghidra: Listing(디스어셈블리), Decompiler(의사코드), Function Graph, Symbol Tree, Function Call Trees.
- JADX: Java 뷰와 Smali 뷰.

### 같은 `.so`가 다르게 보이는 이유

- 디컴파일러 구현이 서로 다르다. Ghidra 디컴파일러, Cutter가 쓰는 디컴파일러, Rizin의 자체 디컴파일러는 변수명, 타입, 루프 표현을 각자 다르게 만든다.
- 함수 프로토타입을 모르면 인자를 `param_1`, `param_2`, 반환형을 `undefined1`처럼 추측한다. Cutter는 Rizin/radare2 분석으로 `arg1`, `arg3`처럼 레지스터 위치 기준 이름을 붙인다.
- 사용하지 않는 인자는 도구마다 다르게 정리된다. 예를 들어 JNI 함수에서 쓰이지 않는 `jobject thiz`가 한쪽에서는 빠지고 다른 쪽에서는 레지스터 이름으로 남는다.
- Ghidra Listing의 `??`는 아직 해석되지 않은 바이트(undefined data)이고, `00h`는 0이라는 바이트 값일 뿐 항상 패딩은 아니다. `undefined1`, `undefined8` 같은 이름은 크기만 정한 미확인 타입이다. 함수 경계는 심볼/함수 목록과 실제 시작 주소로 확인한다. 실제 명령은 함수 시작 주소부터 시작한다.
- Ghidra Listing의 `001004e0 48 8d 64 24 f8`은 `lea rsp, [rsp-8]`이고, 다음 `48 89 d6`은 `mov rsi, rdx`다. Cutter 문서의 같은 주소 명령과 동일하다. 이 `.so`는 ARM64가 아니라 x86-64 빌드다.

Ghidra에서 읽기 좋게 만드는 방법:

1. Symbol Tree에서 대상 함수를 우클릭해 `Edit Function Signature`로 반환형과 인자 타입을 잡는다. 인스턴스 네이티브 메서드라면 `JNIEnv *env`, `jobject thiz`, `jstring str`, 반환형 `int` 순서다. 정적 메서드라면 두 번째 인자가 `jclass clazz`다.
2. `jni.h` 타입을 프로젝트에 넣으면 `JNIEnv*` 구조체 함수 테이블 호출이 더 명확해진다.
3. 변수를 F2로 이름을 바꾼다. 예: `param_1`은 `env`, 문자열 포인터는 `str`, 상수 `0x0b`는 비교 길이 `len`이다.
4. 문자열 명령처럼 디컴파일러가 어색하게 표현하는 부분은 Listing에서 실제 명령과 바이트를 확인한다.
5. 다른 `.so`에서 명령이 이상하게 보이면 Ghidra 프로젝트 창에서 프로그램의 Language와 아키텍처를 확인한다. x86-64는 `x86:LE:64:...`, ARM64는 `AARCH64:LE:64:...` 계열이다.

한 도구 결과가 이상하다고 코드가 틀린 것이 아니다. 다른 도구나 디스어셈블리 보기로 교차 확인하는 것이 정상적인 분석 방법이다.

## 10. 우선순위와 선택 기준

학습은 Java/Smali 계층부터 하는 편이 빠르다. APK 구조와 DEX/Smali를 먼저 이해하면 Frida 후킹과 `.so` 분석이 쉬워진다.

1. JADX로 찾고 읽기.
2. Apktool + Smali로 수정하고 DEX/APK로 재조립.
3. `apksigner`로 서명하고 설치.
4. Frida로 실행 중 동작과 값 확인.
5. `.so`가 대상이면 Ghidra 주력, Cutter 보조로 넘어간다.

목적별 도구:

- Java/Smali 코드를 읽고 위치를 찾을 때: JADX.
- Java/Smali 코드와 리소스/매니페스트를 고치고 APK로 다시 묶을 때: Apktool + Smali.
- 재조립한 APK를 설치할 때: `apksigner`와 `adb install`.
- 실행 중인 Java 메서드나 네이티브 함수의 값을 보고 바꿀 때: Frida.
- `.so`의 기계어를 정적으로 읽고 패치할 때: Ghidra 주력, Cutter 보조.

생략해도 되는 것:

- `baksmali`/`smali` 명령줄 도구는 Apktool이 같은 일을 하므로 따로 쓰지 않아도 된다.
- Cutter는 Ghidra가 있으면 필수는 아니고, 빠른 확인이 필요할 때만 쓰면 된다.
- 다른 유료 도구는 지금 흐름에 필요하지 않다.

한 줄 정리:

- 읽을 때: JADX.
- Java/Smali와 리소스를 고치고 DEX/APK로 다시 합칠 때: Apktool.
- 폰에 넣기 전 도장: `apksigner`.
- `.so` 속을 볼 때: Ghidra 주력, Cutter 보조.
- 실행 중에만 잠깐 바꿀 때: Frida.
