#!/usr/bin/env python3
"""Уменьшает фото товаров для сайта: до 800 px по большей стороне, JPEG q80, без EXIF.

Оригиналы из 1С (до 1,85 МБ, 1920x1080) переносятся в Sofizar/api-samples/img-orig/ — в git они не попадают.
Уже уменьшенные файлы (большая сторона <= 800 px) пропускаются, поэтому скрипт можно запускать повторно.

    python resize_images.py            # frontend/data/img
"""
import os
import shutil
import sys
import time
from pathlib import Path

from PIL import Image, ImageOps

MAX = 800
# можно ограничить время одного запуска: RESIZE_BUDGET=150 python resize_images.py (повторный запуск продолжит)
BUDGET = float(os.environ.get("RESIZE_BUDGET", "0"))
HERE = Path(__file__).resolve().parent
# на хостинге: IMG_DIR=~/public_html/data/img, KEEP_ORIG=0 (оригиналы не храним — при надобности 1С отдаст заново)
IMG = Path(os.environ.get("IMG_DIR") or HERE.parent / "frontend" / "data" / "img")
ORIG = None if os.environ.get("KEEP_ORIG") == "0" else HERE.parent.parent / "api-samples" / "img-orig"


def main() -> int:
    if ORIG:
        ORIG.mkdir(parents=True, exist_ok=True)
    done = skipped = failed = 0
    before = after = 0
    t0 = time.time()
    left = 0
    for f in sorted(IMG.glob("*.jpg")):
        if BUDGET and time.time() - t0 > BUDGET:
            left += 1
            continue
        try:
            with Image.open(f) as im:
                if max(im.size) <= MAX:
                    skipped += 1
                    continue
                size0 = f.stat().st_size
                if ORIG:
                    shutil.copy2(f, ORIG / f.name)
                im.draft("RGB", (MAX, MAX))  # JPEG декодируется сразу в уменьшенном виде — в разы быстрее
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((MAX, MAX), Image.LANCZOS)
                tmp = f.with_suffix(".tmp")
                im.save(tmp, "JPEG", quality=80, optimize=True, progressive=True)
                tmp.replace(f)
                before += size0
                after += f.stat().st_size
                done += 1
        except Exception as e:  # битый файл не должен останавливать остальные
            print(f"ошибка {f.name}: {e}", file=sys.stderr)
            failed += 1
    mb = lambda n: f"{n / 1048576:.1f} МБ"
    if left:
        print(f"не успели: {left}, запустите ещё раз")
    print(f"уменьшено {done} ({mb(before)} -> {mb(after)}), уже малые {skipped}, ошибок {failed}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
