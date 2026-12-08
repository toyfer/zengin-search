#!/usr/bin/env python3
"""Build data/branches-index.json and data/meta.json from the vendored
zengin-code source data (data/banks.json + data/branches/<code>.json).

The index covers only institutions present in banks.json (the canonical
bank list). Source-data also ships branch files for institutions that are
no longer in banks.json (merged/defunct); those are intentionally excluded.

Index row format (arrays, to keep the file small):
  [bankCode, branchCode, name, kana, hira, roma]
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")


def main():
    with open(os.path.join(DATA, "banks.json"), encoding="utf-8") as fh:
        banks = json.load(fh)

    rows = []
    missing = []
    for code in sorted(banks):
        path = os.path.join(DATA, "branches", f"{code}.json")
        if not os.path.exists(path):
            missing.append(code)
            continue
        with open(path, encoding="utf-8") as fh:
            branches = json.load(fh)
        for bcode in sorted(branches):
            b = branches[bcode]
            rows.append([code, b["code"], b["name"], b["kana"],
                         b["hira"], b["roma"]])

    index_path = os.path.join(DATA, "branches-index.json")
    with open(index_path, "w", encoding="utf-8") as fh:
        json.dump(rows, fh, ensure_ascii=False, separators=(",", ":"))

    updated = ""
    src_updated = os.path.join(ROOT, ".source-data", "data", "updated_at")
    meta_path = os.path.join(DATA, "meta.json")
    if os.path.exists(meta_path):
        with open(meta_path, encoding="utf-8") as fh:
            updated = json.load(fh).get("updated_at", "")
    if os.path.exists(src_updated):
        with open(src_updated, encoding="utf-8") as fh:
            updated = fh.read().strip()
    label = ""
    if len(updated) == 8 and updated.isdigit():
        label = f"{updated[:4]}年{int(updated[4:6])}月{int(updated[6:8])}日"
    meta = {"updated_at": updated, "updated_label": label,
            "banks": len(banks), "branches": len(rows)}
    with open(meta_path, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)

    print(f"banks={len(banks)} branches={len(rows)} "
          f"index={os.path.getsize(index_path)} bytes updated_at={updated}")
    if missing:
        print(f"warning: {len(missing)} banks have no branch file: "
              f"{missing[:5]}...", file=sys.stderr)


if __name__ == "__main__":
    main()
