#!/usr/bin/env python3
"""Sync / drift-check vendored copies of the suite theme.

Canonical source: theme/suite.css in THIS repository (toyfer/zengin-search).
Every vendored copy (e.g. postal-search/suite.css) is the canonical file
with ONE extra first line:

    /* VENDORED COPY — canonical: toyfer/zengin-search theme/suite.css vX.Y.Z sha256:xxxxxxxx — do not edit here */

The header carries the first 16 hex chars of the canonical file's SHA-256,
so drift (or a copy synced from a different canonical) is visible at a
glance and verified by `check`.

Usage:
    python3 scripts/sync-theme.py check <copy-path> [<copy-path> ...]
    python3 scripts/sync-theme.py write <copy-path> [<copy-path> ...]

The mode is argv[1] and must be exactly "check" or "write"; target paths
are never scanned for mode keywords. `check` verifies the header line
(when present) and compares the rest byte-for-byte with the canonical
file. Exit code 0 = all copies in sync. See DESIGN.md for the rules.
"""
import hashlib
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


def digest_of(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:16]


def header_line(version: str, digest: str) -> bytes:
    return (
        "/* VENDORED COPY — canonical: toyfer/zengin-search "
        f"theme/suite.css v{version} sha256:{digest} — do not edit here; "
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
    digest = digest_of(canon)
    expected_header = header_line(ver, digest)
    rc = 0
    for t in targets:
        if mode == "write":
            if t.resolve() == CANONICAL.resolve():
                print(f"REFUSED {t} is the canonical file itself; refusing to vendor-header it")
                rc = 1
                continue
            t.parent.mkdir(parents=True, exist_ok=True)
            t.write_bytes(expected_header + canon)
            print(f"WROTE  {t} (suite.css v{ver} sha256:{digest})")
        else:  # check
            if not t.exists():
                print(f"MISSING {t}")
                rc = 1
                continue
            data = t.read_bytes()
            header_ok = (
                data.split(b"\n", 1)[0] + b"\n" == expected_header
                if data.startswith(HEADER_PREFIX.encode("utf-8"))
                else True  # headerless copy (e.g. the canonical itself): body-only check
            )
            if header_ok and strip_header(data) == canon:
                print(f"OK      {t} (suite.css v{ver} sha256:{digest})")
            else:
                print(f"DRIFT   {t} differs from canonical theme/suite.css v{ver} sha256:{digest}")
                rc = 1
    return rc


if __name__ == "__main__":
    sys.exit(main(sys.argv))
