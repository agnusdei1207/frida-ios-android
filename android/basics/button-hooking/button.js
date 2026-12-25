// Universal button hook: spawn with -f, attach with -p.
// spawn: frida -D SERIAL -f PACKAGE -l button.js
// attach: frida -D SERIAL -p PID -l button.js
send("[*] button hook loaded pid=" + Process.id);

Java.perform(function() {
    const target = Java.use("jakhar.aseem.diva.HardcodeActivity");
    target.access.implementation = function(arg1) {
        send("function calling");
        let ret = this.access(arg1);
        send("return value: " + ret);
        return ret;
    };
    send("[*] hooked HardcodeActivity.access");
});