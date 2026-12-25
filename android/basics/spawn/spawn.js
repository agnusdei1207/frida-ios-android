// spawn.js — authorized Android app testing: startup recon and observation.
// Usage:
//   frida -D <serial> -f <package> -l spawn/spawn.js
// Add --pause to stop the app before it runs and resume manually.

function joinArray(values) {
  try {
    const out = [];
    for (let i = 0; i < values.length; i++) out.push(String(values[i]));
    return out.join(" ");
  } catch (e) {
    return String(values);
  }
}

function fieldValue(value) {
  try {
    return value && value.value !== undefined ? value.value : value;
  } catch (e) {
    return value;
  }
}

function safeSend(tag, value) {
  try { send(tag + " " + value); } catch (e) { console.error("[!] " + tag + " " + e); }
}

function reportPackage(activity) {
  try {
    const pm = activity.getPackageManager();
    const pkg = activity.getPackageName();
    const info = pm.getPackageInfo(pkg, 0);
    const appInfo = fieldValue(info.applicationInfo);
    const version = fieldValue(info.versionName);
    const targetSdk = appInfo ? fieldValue(appInfo.targetSdkVersion) : "?";
    safeSend("package", pkg + " version=" + version + " targetSdk=" + targetSdk);
    if (appInfo) safeSend("label", String(pm.getApplicationLabel(appInfo)));

    const activities = fieldValue(pm.getPackageInfo(pkg, 0x00000001).activities);
    if (activities) {
      for (let i = 0; i < activities.length; i++) {
        const ai = activities[i];
        let exported = "?";
        try { exported = ai.exported ? "true" : "false"; } catch (e) {}
        safeSend("activity declared", fieldValue(ai.name) + " exported=" + exported);
      }
    }

    const permissions = fieldValue(pm.getPackageInfo(pkg, 0x00004000).requestedPermissions);
    if (permissions) {
      for (let i = 0; i < permissions.length; i++) {
        safeSend("permission", permissions[i]);
      }
    }
  } catch (e) {
    safeSend("[!] package recon error", e);
  }
}

safeSend("spawn", "pid=" + Process.id + " arch=" + Process.arch);
const modules = Process.enumerateModules();
const main = modules[0];
safeSend("main module", main ? main.path : "?");
safeSend("modules", modules.length);
modules.forEach(function(m) {
  if (/\.so$/.test(m.name)) safeSend("module", m.name + " " + m.path);
});

Java.perform(function() {
  const Build = Java.use("android.os.Build");
  const BuildVersion = Java.use("android.os.Build$VERSION");
  const manufacturer = fieldValue(Build.MANUFACTURER);
  const model = fieldValue(Build.MODEL);
  const sdk = fieldValue(BuildVersion.SDK_INT);
  safeSend("device", manufacturer + " " + model + " sdk=" + sdk);

  const Activity = Java.use("android.app.Activity");
  let packageReported = false;

  Activity.onCreate.overload("android.os.Bundle").implementation = function(bundle) {
    this.onCreate(bundle);
    try {
      safeSend("activity onCreate", this.getClass().getName());
      const action = this.getIntent().getAction();
      if (action) safeSend("intent action", action);
      if (!packageReported) {
        packageReported = true;
        reportPackage(this);
      }
    } catch (e) {
      safeSend("[!] activity hook error", e);
    }
  };

  Activity.onResume.implementation = function() {
    try { safeSend("activity onResume", this.getClass().getName()); } catch (e) {}
    this.onResume();
  };

  Activity.onPause.implementation = function() {
    try { safeSend("activity onPause", this.getClass().getName()); } catch (e) {}
    this.onPause();
  };

  Activity.onDestroy.implementation = function() {
    try { safeSend("activity onDestroy", this.getClass().getName()); } catch (e) {}
    this.onDestroy();
  };

  try {
    const WebView = Java.use("android.webkit.WebView");
    WebView.loadUrl.overload("java.lang.String").implementation = function(url) {
      safeSend("webview loadUrl", url);
      this.loadUrl(url);
    };
    WebView.addJavascriptInterface.overload("java.lang.Object", "java.lang.String").implementation = function(obj, name) {
      let cls = "?";
      try { cls = obj.getClass().getName(); } catch (e) {}
      safeSend("webview addJavascriptInterface", name + " object=" + cls);
      this.addJavascriptInterface(obj, name);
    };
  } catch (e) {
    safeSend("[!] webview hook error", e);
  }

  try {
    const WebViewClient = Java.use("android.webkit.WebViewClient");
    WebViewClient.shouldOverrideUrlLoading.overload("android.webkit.WebView", "java.lang.String").implementation = function(view, url) {
      safeSend("webview shouldOverrideUrlLoading", url);
      return this.shouldOverrideUrlLoading(view, url);
    };
  } catch (e) {
    safeSend("[!] webviewclient hook error", e);
  }

  try {
    const Runtime = Java.use("java.lang.Runtime");
    Runtime.exec.overload("java.lang.String").implementation = function(command) {
      safeSend("runtime exec", command);
      return this.exec(command);
    };
    Runtime.exec.overload("[Ljava.lang.String;").implementation = function(commandArray) {
      safeSend("runtime exec array", joinArray(commandArray));
      return this.exec(commandArray);
    };
  } catch (e) {
    safeSend("[!] runtime hook error", e);
  }

  try {
    const URL = Java.use("java.net.URL");
    URL.$init.overload("java.lang.String").implementation = function(url) {
      if (/^https?:/i.test(url)) safeSend("url", url);
      this.$init(url);
    };
  } catch (e) {
    safeSend("[!] url hook error", e);
  }
});