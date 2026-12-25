import argparse
import sys
from pathlib import Path

import frida
import frida_tools


def get_script(name):
    bridges = Path(frida_tools.__file__).parent / "bridges"
    prefix = ""
    for n, var in (("objc.js", "ObjC"), ("swift.js", "Swift")):
        prefix += (bridges / n).read_text(encoding="utf-8") + f"\nvar {var} = bridge;\n"
    return prefix + Path(name).read_text(encoding="utf-8")


def on_message(message, data):
    print(message["payload"] if message["type"] == "send" else message["stack"])


def get_remote_device(host):
    manager = frida.get_device_manager()
    for device in manager.enumerate_devices():
        if device.type == "remote" and device.id.endswith("@" + host):
            return device
    return manager.add_remote_device(host)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--script", required=True)
    parser.add_argument("--bundle", default="com.google.ios.youtube", help="bundle ID of the app to spawn")
    parser.add_argument("--host", default="192.168.2.3:27042", help="frida-server address")
    args = parser.parse_args()

    device = get_remote_device(args.host)
    pid = device.spawn([args.bundle])
    session = device.attach(pid)
    script = session.create_script(get_script(args.script))
    script.on("message", on_message)
    script.load()
    device.resume(pid)
    sys.stdin.read()


if __name__ == "__main__":
    main()
