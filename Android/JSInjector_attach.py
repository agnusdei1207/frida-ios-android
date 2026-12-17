import argparse
import sys
from pathlib import Path

import frida


def on_message(message, data):
    print(message["payload"] if message["type"] == "send" else message["stack"])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--script", required=True)
    parser.add_argument("--pid", required=True, type=int)
    args = parser.parse_args()

    session = frida.get_usb_device().attach(args.pid)
    script = session.create_script(Path(args.script).read_text(encoding="utf-8"))
    script.on("message", on_message)
    script.load()
    print("Attach Complete")
    sys.stdin.read()


if __name__ == "__main__":
    main()