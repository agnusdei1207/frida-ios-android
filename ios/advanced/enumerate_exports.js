Process.enumerateModules({
  onMatch: function (mod) {
    var exports = Module.enumerateExportsSync(mod.name);
    exports.forEach(function (exp) {
      if (exp.type === "function") {
        send("[Module: " + mod.name + "] [Symbol: " + exp.name + "] [Addr: " + exp.address + "]");
      }
    });
  },
  onComplete: function () {
    send("[*] Module and export enumeration completed.");
  }
});
