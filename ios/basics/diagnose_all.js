// diagnose_all.js
// 리콘 + WKWebView + JS 브릿지 + 네이티브 HTTP 를 한 파일로 관찰.
// 요청을 수정하지 않고 로그만 보냄.

function sendErr(tag, e) {
  try { send(tag + " err=" + e); } catch (_) {}
}

function desc(v) {
  if (v === null || v === undefined) return "null";
  try { return ObjC.unwrap(new ObjC.Object(v).description()); }
  catch (e) { try { return String(v); } catch (_) { return "?"; } }
}

const _hooked = new Set();
function attach(impl, tag, fn) {
  if (!impl) return;
  const key = impl.toString();
  if (_hooked.has(key)) return;
  _hooked.add(key);
  Interceptor.attach(impl, {
    onEnter(args) {
      try { fn(args); } catch (e) { sendErr(tag, e); }
    }
  });
  send("hooked " + tag);
}

function hookMethod(clsName, sel, tag, fn) {
  try {
    const cls = ObjC.classes[clsName];
    if (!cls) { send("missing class " + clsName); return; }
    const m = cls[sel];
    if (!m) { send("missing method " + clsName + " " + sel); return; }
    attach(m.implementation, tag, fn);
  } catch (e) { sendErr(tag, e); }
}

// ---------- 1. 리콘 ----------
send("pid=" + Process.id + " arch=" + Process.arch);
const mods = Process.enumerateModules().map(m => m.name);
send("main=" + mods[0]);
send("ObjC=" + ObjC.available);
send("Swift=" + Swift.available);
send("libswiftCore=" + mods.some(n => n.includes("libswiftCore")));
send("WebKit=" + mods.some(n => n.includes("WebKit")));
send("WKWebView=" + !!ObjC.classes.WKWebView);
send("CAPBridge=" + !!ObjC.classes.CAPBridge);
send("CAPViewController=" + !!ObjC.classes.CAPViewController);
send("CDVViewController=" + !!ObjC.classes.CDVViewController);

// ---------- 2. 요청 출력 공통 ----------
function dumpRequest(req, tag) {
  send(tag + " " + desc(req.HTTPMethod()) + " " + desc(req.URL()));
  try {
    const h = req.allHTTPHeaderFields();
    if (h && !h.isNil()) send("  headers=" + desc(h));
  } catch (e) {}
  try {
    const b = req.HTTPBody();
    if (b && !b.isNil()) send("  bodyLen=" + b.length());
  } catch (e) {}
}

// ---------- 3. WKWebView ----------
hookMethod("WKWebView", "- loadRequest:", "WebView.loadRequest", args =>
  dumpRequest(new ObjC.Object(args[2]), "WebView"));

hookMethod("WKWebView", "- evaluateJavaScript:completionHandler:", "WebView.evalJS", args => {
  const js = desc(new ObjC.Object(args[2]));
  send("WebView.evalJS " + js.slice(0, 300));
});

// ---------- 4. JS <-> native 브릿지 ----------
const msgSel = "- userContentController:didReceiveScriptMessage:";

function dumpScriptMessage(args, tag) {
  const msg = new ObjC.Object(args[3]);
  let body = "?";
  try { body = desc(msg.body()); } catch (e) {}
  send(tag + " name=" + desc(msg.name()) + " body=" + body);
}

function classOf(obj) {
  try { if (obj.$class) return obj.$class; } catch (e) {}
  try { if (obj.$className) return ObjC.classes[obj.$className]; } catch (e) {}
  return null;
}

function attachMessageHandler(handler, tag) {
  try {
    const cls = classOf(handler);
    if (!cls) { send(tag + " no handler class"); return; }
    const m = cls[msgSel];
    if (!m) { send(tag + " no msg method on " + cls.$className); return; }
    attach(m.implementation, tag, args => dumpScriptMessage(args, tag));
  } catch (e) { sendErr(tag, e); }
}

hookMethod("WKUserContentController", "- addScriptMessageHandler:name:", "Bridge.add", args => {
  const name = desc(new ObjC.Object(args[3]));
  const handler = new ObjC.Object(args[2]);
  let hclass = "?";
  try { hclass = classOf(handler).$className; } catch (e) {}
  send("Bridge.add name=" + name + " handler=" + hclass);
  attachMessageHandler(handler, "Bridge.msg(dyn)");
});

// 알려진 브릿지 클래스만 조용히 훅 (전체 클래스 스캔은 앱 crash 유발 가능)
for (const clsName of ["CAPBridge", "CDVViewController"]) {
  if (ObjC.classes[clsName]) {
    hookMethod(clsName, msgSel, "Bridge.msg:" + clsName, args =>
      dumpScriptMessage(args, "Bridge.msg:" + clsName));
  }
}

// ---------- 5. 네이티브 HTTP ----------
hookMethod("NSURLSession", "- dataTaskWithRequest:completionHandler:", "URLSession", args =>
  dumpRequest(new ObjC.Object(args[2]), "URLSession"));
hookMethod("NSURLSession", "- dataTaskWithRequest:", "URLSession", args =>
  dumpRequest(new ObjC.Object(args[2]), "URLSession"));

send("=== ready: 이제 앱을 조작하세요 ===");
