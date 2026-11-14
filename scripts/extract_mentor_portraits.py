#!/usr/bin/env python3
"""Tách 4 chân dung từ Gemini_Generated_Image_7qgtq67qgtq67qgt.png sang WebP nhẹ.

Quy tắc an toàn workspace:
- Chỉ ĐỌC từ 'Hình 20_11/Hinhtraining/', tuyệt đối không sửa/xóa ảnh gốc.
"""

from __future__ import annotations

import json
import unicodedata
from pathlib import Path

from PIL import Image

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = WORKSPACE_ROOT / "public" / "media" / "training" / "mentors"
SOURCE_NAME = "Gemini_Generated_Image_7qgtq67qgtq67qgt.png"

# Tọa độ cắt bên trong 4 khung (loại bỏ đường viền đen của ảnh ghép gốc 2400x1792)
PANEL_CROPS: list[tuple[str, tuple[int, int, int, int]]] = [
    ("mentor-01", (64, 290, 604, 1484)),
    ("mentor-02", (648, 290, 1186, 1484)),
    ("mentor-03", (1231, 290, 1770, 1484)),
    ("mentor-04", (1813, 290, 2353, 1484)),
]


def find_source_image() -> Path:
    for child in WORKSPACE_ROOT.iterdir():
        if child.is_dir() and unicodedata.normalize("NFC", child.name) == "Hình 20_11":
            img_path = child / "Hinhtraining" / SOURCE_NAME
            if img_path.is_file():
                return img_path
    raise FileNotFoundError(f"Không tìm thấy {SOURCE_NAME} trong 'Hình 20_11/Hinhtraining'.")


def main() -> int:
    src_path = find_source_image()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    outputs = []
    with Image.open(src_path) as raw:
        rgb = raw.convert("RGB")
        for mentor_id, box in PANEL_CROPS:
            cropped = rgb.crop(box)
            target_w = 270
            target_h = round(cropped.height * target_w / cropped.width)
            resized = cropped.resize((target_w, target_h), Image.Resampling.LANCZOS)
            out_path = OUT_DIR / f"{mentor_id}.webp"
            resized.save(out_path, format="WEBP", quality=86, method=6)
            outputs.append(
                {
                    "id": mentor_id,
                    "path": f"/media/training/mentors/{mentor_id}.webp",
                    "width": target_w,
                    "height": target_h,
                    "bytes": out_path.stat().st_size,
                }
            )

    print(json.dumps({"outputs": outputs}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
