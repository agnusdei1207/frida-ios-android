send("attached pid=" + Process.id + " ObjC=" + ObjC.available);

function describe(v) {
  if (v === null || v === undefined) return "null";
  try { return new ObjC.Object(v).toString(); } catch (e) { return v.toString(); }
}

function hook(cls, sel, argc) {
  const m = ObjC.classes[cls][sel];
  Interceptor.attach(m.implementation, {
    onEnter(args) {
      const a = [];
      for (let i = 0; i < argc; i++) a.push(describe(args[2 + i]));
      send(cls + " " + sel + " " + a.join(" | "));
    },
    onLeave(r) { send("ret " + describe(r)); }
  });
}

hook("NSString", "- stringByAppendingString:", 1);
hook("NSUserDefaults", "- setObject:forKey:", 2);
