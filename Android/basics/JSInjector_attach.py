import argparse
import sys
from pathlib import Path

import frida


def on_message(message, data):
    # Print messages sent by the JS script, and errors with their stack.
    print(message["payload"] if message["type"] == "send" else message["stack"])


def main():
    parser = argparse.ArgumentParser()
    # JS file to inject and the id of the running target process.
    parser.add_argument("--script", required=True)
    parser.add_argument("--pid", required=True, type=int)
    # Optional USB device id or name when multiple USB devices are connected.
    parser.add_argument("--device")
    args = parser.parse_args()

    # Attach to the running process over USB.
    if args.device:
        device = frida.get_device(args.device, timeout=5)
    else:
        device = frida.get_usb_device()
    session = device.attach(args.pid)
    # Read the JS file and load it into the target process.
    script = session.create_script(Path(args.script).read_text(encoding="utf-8"))
    script.on("message", on_message)
    script.load()
    # The script is loaded and running, so injection succeeded.
    print("Attach Complete")
    # Keep the script alive so hooks stay attached.
    sys.stdin.read()


if __name__ == "__main__":
    main()