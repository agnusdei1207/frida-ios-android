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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--script", required=True)
    parser.add_argument("--pid", required=True, type=int)
    args = parser.parse_args()

    session = frida.get_usb_device().attach(args.pid)
    script = session.create_script(get_script(args.script))
    script.on("message", on_message)
    script.load()
    sys.stdin.read()


if __name__ == "__main__":
    main()
