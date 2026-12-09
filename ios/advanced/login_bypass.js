if (!ObjC.available) throw new Error("ObjC unavailable");

var cls = ObjC.classes["LoginValidate"];
if (!cls) throw new Error("LoginValidate not found");

var addr = cls["+ isLoginValidated"].implementation;

Interceptor.attach(addr, {
  onEnter: function (args) {
    console.log("[+] isLoginValidated called");
  },
  onLeave: function (retval) {
    console.log("[-] original: " + retval.toInt32());
    retval.replace(0x1);
    console.log("[+] patched: " + retval.toInt32());
  }
});
