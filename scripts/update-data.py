#!/usr/bin/env python3
"""Refresh the vendored Zengin data from zengin-code/source-data.

Usage:
    python3 scripts/update-data.py

It clones (or pulls, if already cloned) the source-data repository into
.source-data/, copies data/banks.json and data/branches/*.json into
data/, then rebuilds data/branches-index.json and data/meta.json via
scripts/build-index.py. Afterwards, review `git status`, commit and push.

Source: https://github.com/zengin-code/source-data (updated monthly-ish
from the Japanese Bankers Association data).
"""
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, ".source-data")
REPO = "https://github.com/zengin-code/source-data.git"


def run(*args):
    print("+", " ".join(args))
    subprocess.run(args, check=True)


def main():
    if os.path.isdir(os.path.join(SRC, ".git")):
        run("git", "-C", SRC, "pull", "--ff-only")
    else:
        if os.path.islink(SRC):
            os.unlink(SRC)
        elif os.path.exists(SRC):
            shutil.rmtree(SRC)
        run("git", "clone", "--depth", "1", REPO, SRC)

    src_data = os.path.join(SRC, "data")
    dst_data = os.path.join(ROOT, "data")
    shutil.copyfile(os.path.join(src_data, "banks.json"),
                    os.path.join(dst_data, "banks.json"))

    dst_branches = os.path.join(dst_data, "branches")
    if os.path.isdir(dst_branches):
        shutil.rmtree(dst_branches)
    os.makedirs(dst_branches)
    count = 0
    for name in os.listdir(os.path.join(src_data, "branches")):
        if name.endswith(".json"):
            shutil.copyfile(os.path.join(src_data, "branches", name),
                            os.path.join(dst_branches, name))
            count += 1
    print(f"copied banks.json and {count} branch files")

    run(sys.executable, os.path.join(ROOT, "scripts", "build-index.py"))
    print("Done. Review with `git status`, then commit and push.")


if __name__ == "__main__":
    main()
