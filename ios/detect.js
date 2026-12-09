send("pid=" + Process.id + " arch=" + Process.arch);
const modules = Process.enumerateModules().map(m => m.name);
send("main=" + modules[0]);
send("ObjC=" + ObjC.available);
send("Swift=" + Swift.available);
send("libswiftCore=" + modules.some(n => n.includes("libswiftCore")));
send("WebKit=" + modules.some(n => n.includes("WebKit")));
send("WKWebView=" + !!ObjC.classes.WKWebView);
