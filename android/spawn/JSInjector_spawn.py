import argparse
import subprocess
import sys


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--script", required=True)
    parser.add_argument("--package", required=True)
    parser.add_argument("--device")
    args = parser.parse_args()

    cmd = ["frida"]
    if args.device:
        cmd += ["-D", args.device]
    cmd += ["-f", args.package, "-l", args.script]
    print("run:", " ".join(cmd))
    return subprocess.call(cmd)


if __name__ == "__main__":
    sys.exit(main())