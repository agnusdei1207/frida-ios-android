send("WKWebView=" + !!ObjC.classes.WKWebView);

function hook(cls, sel, argc) {
  const m = ObjC.classes[cls][sel];
  Interceptor.attach(m.implementation, {
    onEnter(args) {
      const a = [];
      for (let i = 0; i < argc; i++) a.push(new ObjC.Object(args[2 + i]).toString());
      send(cls + " " + sel + " " + a.join(" | "));
    }
  });
}

hook("WKWebView", "- loadRequest:", 1);
hook("WKUserContentController", "- addScriptMessageHandler:name:", 2);
