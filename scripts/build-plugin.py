#!/usr/bin/env python3
import hashlib
import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "quick-padding-spacing")
OUT_DIR = os.path.join(ROOT, "download")
OUT = os.path.join(OUT_DIR, "quick-padding-spacing-v1.0.0.zip")
FILES = ["manifest.json", "main.js", "index.html", "style.css", "icon.svg"]
FIXED_TIME = (2026, 1, 1, 0, 0, 0)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    missing = [f for f in FILES if not os.path.isfile(os.path.join(SRC, f))]
    if missing:
        raise SystemExit("missing plugin files: " + ", ".join(missing))

    with zipfile.ZipFile(OUT, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for name in FILES:
            src_path = os.path.join(SRC, name)
            info = zipfile.ZipInfo(name, date_time=FIXED_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(src_path, "rb") as fh:
                zf.writestr(info, fh.read())

    with open(OUT, "rb") as fh:
        digest = hashlib.sha256(fh.read()).hexdigest()

    size = os.path.getsize(OUT)
    print(f"wrote {OUT}")
    print(f"bytes {size}")
    print(f"sha256 {digest}")
    print("entries " + ",".join(FILES))
    return digest


if __name__ == "__main__":
    main()
