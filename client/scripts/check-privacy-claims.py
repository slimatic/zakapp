#!/usr/bin/env python3
"""Fail on trust wording that the current code cannot support.

The app stores client-originated rows as ciphertext, but the login password is
sent to the server and sync runs for signed-in accounts. Until the auth split
lands, copy must not promise end-to-end encryption, zero knowledge, a server
that cannot read data, or a "cloud" the self-hosted app does not use.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent / "src"
BANNED = re.compile(
    r"end[- ]to[- ]end encrypt|zero[- ]knowledge|server cannot read|ZakApp Cloud|"
    r"local only unless|unless you explicitly enable",
    re.IGNORECASE,
)


def strip_comment(line: str) -> str:
    s = line.strip()
    if s.startswith(("//", "*", "/*")):
        return ""
    return line


def main() -> int:
    failures = []
    for path in sorted(ROOT.rglob("*.tsx")) + sorted(ROOT.rglob("*.json")):
        if "__tests__" in path.parts or ".test." in path.name:
            continue
        if path.suffix == ".json":
            if "locales" not in path.parts:
                continue
            data = json.loads(path.read_text(encoding="utf-8"))
            for key, value in _flatten(data):
                if BANNED.search(value):
                    failures.append(f"{path.relative_to(ROOT)}: {key}: {value[:90]}")
        else:
            for i, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
                if BANNED.search(strip_comment(line)):
                    failures.append(f"{path.relative_to(ROOT)}:{i}: {line.strip()[:100]}")
    for f in failures:
        print("FAIL", f)
    if failures:
        print(f"\nFAIL: {len(failures)} banned trust phrase(s). Use the accurate wording in design/DESIGN.md.")
        return 1
    print("ok   no banned trust phrasing in visible UI strings")
    return 0


def _flatten(obj, prefix=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from _flatten(v, f"{prefix}.{k}" if prefix else k)
    elif isinstance(obj, str):
        yield prefix, obj


if __name__ == "__main__":
    sys.exit(main())
