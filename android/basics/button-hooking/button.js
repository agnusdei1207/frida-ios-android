// 버튼 후킹 스크립트
// 스폰: 앱을 새로 띄우면서 훅을 설치한다. PID는 필요 없다.
// 예시: frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l button.js
// 어태치: 이미 실행 중인 앱에 붙인다. PID가 필요하다.
// 예시: frida -D ce10171ad14cbc1501 -p 30983 -l button.js
// 30983은 예시 PID이고, 실제 값은 pidof로 확인한다.
send("[*] button hook loaded pid=" + Process.id);

Java.perform(function() {
    // HardcodeActivity의 access()를 가로챈다.
    const target = Java.use("jakhar.aseem.diva.HardcodeActivity");
    target.access.implementation = function(arg1) {
        // 원래 호출 전에 알림을 보낸다.
        send("function calling");
        // 원본 메서드를 호출하고 결과를 받는다.
        let ret = this.access(arg1);
        // 반환 값을 보낸다.
        send("return value: " + ret);
        return ret;
    };
    // 훅 설치 완료를 알린다.
    send("[*] hooked HardcodeActivity.access");
});