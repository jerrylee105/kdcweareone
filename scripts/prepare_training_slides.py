#!/usr/bin/env python3
"""Convert training slide screenshots from Hình 20_11/Hinhtraining/slidetaphuan into optimized WebP assets."""

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "Hi\u0300nh 20_11" / "Hinhtraining" / "slidetaphuan"
OUT_FULL = ROOT / "public" / "media" / "training" / "slides" / "full"
OUT_THUMB = ROOT / "public" / "media" / "training" / "slides" / "thumb"


def convert_one(src_path: Path, index: int) -> tuple[str, int, int]:
    OUT_FULL.mkdir(parents=True, exist_ok=True)
    OUT_THUMB.mkdir(parents=True, exist_ok=True)

    stem = f"training-slide-{index:02d}"
    with Image.open(src_path) as img:
        rgb = img.convert("RGB")
        w, h = rgb.size

        full_w = min(1280, w)
        full_h = round(h * full_w / w)
        full_img = rgb.resize((full_w, full_h), Image.Resampling.LANCZOS)
        full_path = OUT_FULL / f"{stem}.webp"
        full_img.save(full_path, format="WEBP", quality=82, method=6)

        thumb_w = min(420, w)
        thumb_h = round(h * thumb_w / w)
        thumb_img = rgb.resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        thumb_path = OUT_THUMB / f"{stem}.webp"
        thumb_img.save(thumb_path, format="WEBP", quality=80, method=6)

        return stem, full_w, full_h


def main() -> None:
    pngs = sorted(SRC_DIR.glob("*.png"))
    if not pngs:
        raise FileNotFoundError(f"No PNG slides found in {SRC_DIR}")

    print(f"Found {len(pngs)} source slide PNGs in {SRC_DIR}")
    for idx, p in enumerate(pngs, start=1):
        stem, w, h = convert_one(p, idx)
        full_bytes = (OUT_FULL / f"{stem}.webp").stat().st_size
        thumb_bytes = (OUT_THUMB / f"{stem}.webp").stat().st_size
        print(f"  {stem}: {p.name} -> {w}x{h} (full={full_bytes}B, thumb={thumb_bytes}B)")


if __name__ == "__main__":
    main()
