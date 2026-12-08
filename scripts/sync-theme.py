#!/usr/bin/env python3
"""Sync / drift-check vendored copies of the suite theme.

Canonical source: theme/suite.css in THIS repository (toyfer/zengin-search).
Every vendored copy (e.g. postal-search/suite.css) is the canonical file
with ONE extra first line:

    /* VENDORED COPY — canonical: toyfer/zengin-search theme/suite.css vX.Y.Z — do not edit here */

Usage:
    python3 scripts/sync-theme.py check <copy-path> [<copy-path> ...]
    python3 scripts/sync-theme.py write <copy-path> [<copy-path> ...]

`check` strips the VENDORED COPY line (if present) and compares the rest
byte-for-byte with the canonical file. Exit code 0 = all copies in sync.
See DESIGN.md for the vendoring rules.
"""
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
CANONICAL = REPO_ROOT / "theme" / "suite.css"
HEADER_PREFIX = "/* VENDORED COPY"


def canonical_bytes() -> bytes:
    return CANONICAL.read_bytes()


def version_of(data: bytes) -> str:
    m = re.search(rb"suite\.css v(\d+\.\d+\.\d+)", data)
    return m.group(1).decode() if m else "0.0.0"


def header_line(version: str) -> bytes:
    return (
        "/* VENDORED COPY — canonical: toyfer/zengin-search "
        f"theme/suite.css v{version} — do not edit here; "
        "edit the canonical and re-sync. */\n"
    ).encode("utf-8")


def strip_header(data: bytes) -> bytes:
    if data.startswith(HEADER_PREFIX.encode("utf-8")):
        nl = data.find(b"\n")
        return data[nl + 1:] if nl >= 0 else b""
    return data


def main(argv):
    if len(argv) < 3 or argv[1] not in ("check", "write"):
        print(__doc__)
        return 2
    mode, targets = argv[1], [Path(p) for p in argv[2:]]
    canon = canonical_bytes()
    ver = version_of(canon)
    rc = 0
    for t in targets:
        if mode == "write":
            t.parent.mkdir(parents=True, exist_ok=True)
            t.write_bytes(header_line(ver) + canon)
            print(f"WROTE  {t} (suite.css v{ver})")
        else:  # check
            if not t.exists():
                print(f"MISSING {t}")
                rc = 1
            elif strip_header(t.read_bytes()) == canon:
                print(f"OK      {t} (suite.css v{ver})")
            else:
                print(f"DRIFT   {t} differs from canonical theme/suite.css v{ver}")
                rc = 1
    return rc


if __name__ == "__main__":
    sys.exit(main(sys.argv))
