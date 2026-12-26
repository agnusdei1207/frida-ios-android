// Button hook for HardcodeActivity.access(View).
// Spawn: frida -D SERIAL -f PACKAGE -l button.js (no PID required).
// Example: frida -D ce10171ad14cbc1501 -f jakhar.aseem.diva -l button.js
// Attach: frida -D SERIAL -p PID -l button.js (PID required).
// Example: frida -D ce10171ad14cbc1501 -p 30983 -l button.js
// 30983 is an example PID; get the real value with pidof.
send("[*] button hook loaded pid=" + Process.id);

Java.perform(function() {
    // Hook HardcodeActivity.access(View). arg1 is the View argument.
    const target = Java.use("jakhar.aseem.diva.HardcodeActivity");
    target.access.implementation = function(arg1) {
        // Send a log before calling the original method.
        send("function calling");
        // Call the original method and capture its return value.
        let ret = this.access(arg1);
        // Log the return value; undefined is normal for a void method.
        send("return value: " + ret);
        return ret;
    };
    // Confirm that the hook was installed.
    send("[*] hooked HardcodeActivity.access");
});