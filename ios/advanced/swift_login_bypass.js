send("[*] swift_login_bypass.js injected");

var moduleName = "libswiftCore.dylib";
var symbolName = "_T0s2eeoiSbxSg_ABts9EquatableRzlF";
var hookPtr = Module.findExportByName(moduleName, symbolName);

if (!hookPtr) throw new Error("symbol not found: " + moduleName + "!" + symbolName);
send("[+] hookPtr: " + hookPtr);

Interceptor.attach(hookPtr, {
  onEnter: function (args) {
    send("[+] target function called");
  },
  onLeave: function (retval) {
    send("[-] original: " + retval.toInt32());
    retval.replace(1);
    send("[+] patched: " + retval.toInt32());
  }
});
