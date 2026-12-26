// List loaded modules and the function exports of libdivajni.so.
var TARGET_SO = "libdivajni.so";

send("[*] pid=" + Process.id);

var target = null;
Process.enumerateModules().forEach(function (mod) {
  send("MODULE\t" + mod.name);
  if (mod.name === TARGET_SO) {
    target = mod;
  }
});

if (target === null) {
  send("[!] " + TARGET_SO + " not loaded");
} else {
  send("[+] " + TARGET_SO + " path=" + target.path);
  // Keep only exported functions.
  target.enumerateExports()
    .filter(function (exp) { return exp.type === "function"; })
    .forEach(function (exp) {
      send("EXPORT\t" + exp.name + "\t" + exp.address);
    });
}
