# APK 분석·수정 도구 정리

APK(Android Application Package)를 다루는 도구는 역할이 다르다. JADX는 읽기용, Apktool은 Smali 수정·재조립용, 서명 도구는 재조립한 APK 설치용, IDA/Ghidra는 `.so` 네이티브 코드용이다. 도구가 겹쳐 보이는 이유는 분석(읽기)과 수정·재빌드(쓰기), 그리고 Java 계층과 네이티브 계층을 따로 다루기 때문이다.

## 1. 한눈에 보기

- JADX(자드엑스): APK나 `classes.dex`를 Java 형태로 보여 주는 읽기 전용 디컴파일러. 검색과 흐름 파악용이며 APK를 다시 만들지 않는다.
- Apktool(에이피케이툴): APK를 Smali와 리소스로 풀고, 수정한 Smali와 리소스를 다시 DEX와 APK로 묶는 도구.
- Smali(스매리): DEX 바이트코드를 사람이 읽고 고칠 수 있는 텍스트로 표현한 언어. Java가 아니라서 Java와 1:1 대응이 아니다.
- 서명 도구: `apksigner`, `uber-apk-signer`. 재조립하거나 수정한 APK에 서명을 다시 붙인다. 서명이 원본과 다르면 Android가 설치를 거부하거나 업데이트로 받지 않는다.
- IDA / Ghidra(기드라): APK 안 `lib/<abi>/*.so`에 있는 네이티브 ELF 바이너리를 디스어셈블·디컴파일하고 패치하는 도구. Cutter(리진)도 같은 용도다.

## 2. APK가 만들어지는 과정

Android 앱 빌드는 대략 다음 순서다.

1. Java/Kotlin 소스를 컴파일한다.
   - Java는 `javac`, Kotlin은 `kotlinc`로 JVM 바이트코드인 `.class`를 만든다.
   - 디버그 빌드는 원본 메서드 이름과 줄 번호가 일부 남을 수 있다.

2. JVM 바이트코드를 DEX로 변환한다.
   - D8 또는 R8이 `.class`를 Dalvik Executable(`classes.dex`)로 바꾼다.
   - DEX는 Android Runtime(ART)이 읽는 레지스터 기반 바이트코드다. JVM 바이트코드와 형식이 다르다.
   - 메서드 수가 64K를 넘으면 `classes2.dex`, `classes3.dex`처럼 여러 DEX로 나뉜다.

3. 리소스를 컴파일한다.
   - AAPT2가 `res/`의 레이아웃, 문자열, 이미지, 테마를 컴파일한다.
   - `AndroidManifest.xml`과 리소스는 바이너리 XML과 `resources.arsc`(리소스 테이블)로 변환된다. APK 안의 XML은 사람이 읽는 텍스트가 아니다.

4. 네이티브 라이브러리를 넣는다.
   - C/C++/Rust/Go 등으로 만든 `.so`를 CPU 아키텍처별 폴더 `lib/arm64-v8a/`, `lib/armeabi-v7a/`, `lib/x86_64/` 등에 넣는다.
   - Android NDK(Native Development Kit) clang이 소스를 ELF(Executable and Linkable Format) 공유 라이브러리로 빌드한다.

5. 패키징한다.
   - DEX, 컴파일된 리소스, `AndroidManifest.xml`, `lib/*.so`, `META-INF/` 등을 ZIP 형식으로 묶어 APK를 만든다. APK는 확장자가 `.apk`인 ZIP이다.

6. 정렬과 서명을 한다.
   - `zipalign`으로 압축하지 않은 항목의 정렬을 맞춰 런타임 메모리 매핑이 효율적으로 되게 한다.
   - `apksigner`로 v1(JAR), v2, v3 등 서명 스킴을 붙인다.
   - 서명이 없거나 원본과 다른 APK는 일반 기기에 설치되지 않는다.

## 3. APK를 해체하는 과정

APK를 `unzip`으로 풀면 ZIP 안에 다음이 나온다.

```text
AndroidManifest.xml     바이너리 AXML. 텍스트 편집기로 안 열림
resources.arsc          리소스 테이블
res/                    컴파일된 리소스
classes.dex             Dalvik 바이트코드
classes2.dex            있으면 추가 DEX
lib/arm64-v8a/*.so      네이티브 ELF
META-INF/               v1 서명 정보 등
```

APK 구조를 확인하는 명령이다.

```bash
unzip -l /path/to/app.apk
```

### JADX가 하는 일

JADX는 `classes*.dex`를 읽어 Java 소스 비슷한 형태로 디컴파일한다. 그러므로 화면에서 문자열, URL, 클래스 이름, 메서드 호출 흐름을 찾기 좋다.

- GUI에서 Java와 Smali 탭을 오갈 수 있다.
- 리소스와 매니페스트도 읽을 수 있다.
- 디컴파일 결과는 원본 Java 그대로가 아니다. 난독화, 인라인, 예외 처리, 최적화 때문에 일부 코드는 읽기 어렵게 나오거나 깨질 수 있다.
- JADX는 읽기용이다. 결과를 APK로 다시 묶는 빌드 기능은 없고, Gradle 프로젝트 내보내기도 원본 앱을 그대로 재현하는 용도가 아니다.

### Apktool이 하는 일

Apktool은 APK를 디코드해 수정 가능한 형태로 만든다.

```bash
apktool d /path/to/app.apk -o /path/to/app-out
```

- `AndroidManifest.xml`: 바이너리 AXML을 사람이 읽는 XML로 복원한다.
- `res/`: 컴파일된 리소스를 다시 원본에 가까운 파일로 복원한다.
- `smali/`, `smali_classes2/` 등: `classes*.dex`를 Smali로 디스어셈블한다.
- `lib/`: `.so`는 그대로 복사된다. Apktool은 `.so` 내부 기계어를 분해하거나 고치지 않는다.
- 일부 앱은 리소스 구조나 AAPT2 기능 때문에 디코드/재조립이 완전하지 않을 수 있다.

수정한 뒤 다시 묶는다.

```bash
apktool b /path/to/app-out -o /path/to/app-patched.apk
```

Apktool은 내부적으로 Smali를 DEX로 어셈블하고 리소스를 다시 컴파일해 ZIP으로 묶는다. 이 단계에서 원본 서명은 사라진다.

### Smali란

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

## 4. 실전 순서: 찾기, 고치기, 다시 묶기, 설치

1. JADX로 어디를 고칠지 찾는다.

   ```bash
   jadx-gui /path/to/app.apk
   ```

   문자열 검색으로 클래스와 메서드를 찾고, Java 코드와 Smali 탭을 대조한다.

2. Apktool로 APK를 푼다.

   ```bash
   apktool d /path/to/app.apk -o /path/to/app-out
   ```

3. 해당 Smali 파일을 수정한다. Java 코드가 아니라 Smali 문법과 레지스터 규칙을 지켜야 한다.

4. Apktool로 다시 묶는다.

   ```bash
   apktool b /path/to/app-out -o /path/to/app-patched.apk
   ```

5. 서명한다.

   ```bash
   apksigner sign --ks ~/.android/debug.keystore --ks-key-alias androiddebugkey /path/to/app-patched.apk
   ```

   Android SDK build-tools의 `apksigner`를 쓰는 경우 경로를 지정한다. `uber-apk-signer`를 쓰면 다음처럼 실행한다.

   ```bash
   java -jar /path/to/uber-apk-signer.jar --apks /path/to/app-patched.apk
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

## 5. .so는 뭔데 따로 보나

`.so`는 Android에서 쓰는 네이티브 공유 라이브러리다. Linux의 ELF 공유 라이브러리(`.so`, shared object)와 같은 형식이고, CPU가 직접 실행하는 기계어가 들어 있다.

- Java/Kotlin 코드는 DEX 바이트코드로 ART가 해석하거나 JIT/AOT 컴파일해 실행한다.
- `.so`는 ARM64, ARM32, x86_64 같은 CPU 아키텍처별 기계어와 ELF 헤더, 섹션, 심볼 테이블, 재배치 정보로 이루어진다.
- C/C++로 작성한 코어 로직, 암호화, 게임 엔진, 라이선스 검증, JNI 브리지가 `.so`에 있는 경우가 많다.
- APK에는 같은 코드를 여러 ABI(Application Binary Interface)로 넣어 두기도 한다. 기기는 자기 아키텍처에 맞는 폴더의 `.so`를 `dlopen`으로 로드한다.

Java에서 `public native int access(String str);`처럼 선언한 `native` 메서드는 JNI(Java Native Interface)를 통해 `.so`의 함수를 부른다. JNI export 이름은 패키지/클래스/메서드를 밑줄로 이어 붙인다. 예를 들어 `jakhar.aseem.diva.DivaJni.access`는 `Java_jakhar_aseem_diva_DivaJni_access`가 된다.

이라서 JADX와 Apktool로는 `.so` 내부를 고칠 수 없다.

- JADX: DEX를 Java로 보여 줄 뿐 ELF 기계어는 디컴파일하지 않는다.
- Apktool: `.so`를 수정 가능한 텍스트로 풀지 않고 그대로 복사한다. Smali를 고쳐도 `.so` 안의 검증 로직은 바뀌지 않는다.
- `.so`를 바꾸려면 ELF를 아는 디스어셈블러/디컴파일러로 함수와 분기를 찾아 패치하거나, 원본 소스가 있으면 NDK로 다시 빌드해 APK에 교체하고 재서명해야 한다.
- 원본 `.so`는 심볼이 strip되어 함수 이름이 사라진 경우가 많고, ARM64 명령어와 레지스터 규약을 읽어야 한다. 그래서 Java/Smali 분석과 다른 도구와 지식이 필요하다.

## 6. Ghidra와 IDA, 뭐가 다른가

둘 다 ELF `.so`를 열어 디스어셈블하고, 가능하면 C 비슷한 의사코드로 디컴파일하며, 함수 호출 그래프와 문자열을 추적하는 범용 리버스 엔지니어링 도구다. 일반적인 Android ARM64 `.so` 분석은 양쪽 모두 가능하다. IDA를 반드시 써야 하는 것은 아니다.

Ghidra(기드라):

- NSA가 공개한 무료 오픈소스 도구다.
- ELF, PE, Mach-O, DEX 등 여러 형식과 ARM, ARM64, x86, MIPS 등 여러 아키텍처를 지원한다.
- 내장 디컴파일러가 있고, Java/Python 스크립트와 헤드리스 실행으로 자동화할 수 있다.
- Android `.so` 입문용으로 충분한 경우가 많다. Cutter(리진)도 GUI와 디컴파일러를 제공하므로 대안이 된다.

IDA(아이다):

- 상용 도구다. IDA Pro와 Hex-Rays 디컴파일러를 함께 쓰는 것이 일반적이다.
- 디컴파일러 완성도, 디버거 연동, FLIRT(라이브러리 시그니처), 플러그인 생태계, 대형 바이너리 분석 워크플로가 강점이다.
- 분석가마다 익숙한 조작법과 플러그인이 있어 실무에서 선호되지만, "Ghidra로는 안 되는 `.so` 분석"이 일반적인 것은 아니다.
- 무료 IDA Free는 기능과 지원 아키텍처에 제한이 있어, IDA Pro를 쓰는 예시와 혼동하면 안 된다.

커버 범위 차이라기보다 도구 성격 차이로 보면 된다.

- 정적 디컴파일 커버리지는 Ghidra와 IDA Pro가 상당히 겹친다. 최신·희귀 아키텍처, 특정 포맷, 디컴파일 품질, 디버거, 플러그인은 도구마다 차이가 있다.
- IDA는 유료 라이선스와 상용 지원, 디컴파일러 품질, 생태계가 강점이다.
- Ghidra는 무료, 스크립팅, 자동화, 여러 형식 지원이 강점이다.
- 동적 분석은 Frida로 네이티브 export나 주소를 후킹해 호출 값과 반환 값을 바로 보는 방법도 있다. 정적 분석이 어려운 난독화 코드에서는 이쪽이 더 빠를 수 있다.

## 7. 언제 무엇을 쓰나

- 코드 읽기와 위치 찾기: JADX.
- Java 계층 수정, 리소스/매니페스트 변경, APK 재조립: Apktool + Smali.
- 재조립 APK 설치: 서명 도구와 `adb install`.
- 실행 중 동작 관찰이나 값 변조: Frida attach/spawn.
- `.so` 네이티브 로직 정적 분석·패치: Ghidra, IDA, 또는 Cutter.

기억할 룰:

- 읽을 때: JADX.
- 고치고 DEX/APK로 다시 합칠 때: Apktool.
- 폰에 넣기 전 도장: 서명 도구.
- `.so` 속을 볼 때: Ghidra / IDA / Cutter.
- 실행 중에만 잠깐 바꿀 때: Frida.
