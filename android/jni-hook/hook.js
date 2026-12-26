// Hook a JNI export only after libdivajni.so has been loaded.
var TARGET_SO = "libdivajni.so";
var TARGET_SYMBOL = "Java_jakhar_aseem_diva_DivaJni_access";
var didHook = false;

function hookTarget() {
  if (didHook) {
    return;
  }

  // The library may not be loaded yet; the loader hook retries after dlopen.
  var target;
  try {
    target = Process.getModuleByName(TARGET_SO).getExportByName(TARGET_SYMBOL);
  } catch (e) {
    send("[!] not ready: " + TARGET_SO + "!" + TARGET_SYMBOL);
    return;
  }

  // Print the call and return value of the native export.
  Interceptor.attach(target, {
    onEnter: function () {
      send("[>] " + TARGET_SYMBOL + " called");
    },
    onLeave: function (retval) {
      send("[<] " + TARGET_SYMBOL + " output=" + (retval.isNull() ? 0 : retval.toInt32()));
    }
  });

  didHook = true;
  send("[+] hooked " + TARGET_SYMBOL);
}

function watchLoader(loaderName) {
  // Read the library path argument and hook the target after a successful load.
  var loader = Module.getGlobalExportByName(loaderName);
  Interceptor.attach(loader, {
    onEnter: function (args) {
      this.path = args[0].isNull() ? null : Memory.readUtf8String(args[0]);
    },
    onLeave: function (retval) {
      if (didHook || retval.isNull() || this.path === null || this.path.indexOf(TARGET_SO) === -1) {
        return;
      }
      send("[*] loaded " + this.path);
      hookTarget();
    }
  });
  send("[*] watching " + loaderName);
}

send("[*] Injected JavaScript pid=" + Process.id);
watchLoader("dlopen");
watchLoader("android_dlopen_ext");
