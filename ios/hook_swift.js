send("Swift=" + Swift.available);
send("modules=" + Object.keys(Swift.modules).join(", "));

const MODULE = "CapacitorShare";
const CLASS = "SharePlugin";
const METHOD = "share(";

const cls = Swift.classes[CLASS];
if (cls && cls.$moduleName === MODULE) {
  for (const key of Object.keys(cls.$methods || {})) {
    const m = cls.$methods[key];
    if (!m.name.includes(METHOD)) continue;
    Swift.Interceptor.attach(m.address, {
      onEnter(args) { send(m.name + " argc=" + args.length); },
      onLeave(ret) { send("ret " + ret); }
    });
    send("hooked " + m.address);
  }
}
