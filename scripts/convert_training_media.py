#!/usr/bin/env python3
"""Chuyển đổi 8 ảnh và 1 video trong 'Hình 20_11/Hinhtraining' sang public/media/training/.

Quy tắc an toàn workspace:
- Chỉ ĐỌC từ 'Hình 20_11/Hinhtraining/', tuyệt đối không sửa/xóa bản gốc.
- Thư mục tạm '.cache_training_media/' được dọn sạch trước khi thoát.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import unicodedata
from pathlib import Path
from typing import Any

from PIL import Image, ImageOps

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = WORKSPACE_ROOT / ".cache_training_media"
MEDIA_DIR = WORKSPACE_ROOT / "public" / "media"
TRAIN_MEDIA_DIR = MEDIA_DIR / "training"
FULL_DIR = TRAIN_MEDIA_DIR / "full"
THUMB_DIR = TRAIN_MEDIA_DIR / "thumb"
VIDEO_DIR = TRAIN_MEDIA_DIR / "videos"
POSTER_DIR = VIDEO_DIR / "posters"

FFMPEG_BIN = "/opt/homebrew/bin/ffmpeg"
FFPROBE_BIN = "/opt/homebrew/bin/ffprobe"

MAX_TOTAL_MEDIA_BYTES = 35 * 1024 * 1024

PHOTO_MAP: list[tuple[str, str]] = [
    (
        "training-photo-01",
        "1794641195144_8907399539890196435_g2378765459336874829_4a11b4258eb726e5f27abdd1ea37ff4d.jpg",
    ),
    (
        "training-photo-02",
        "1794641195111_8907399539890196435_g2378765459336874829_c5ba15b4df3a375d27c8b2d3fbeb2f09.jpg",
    ),
    (
        "training-photo-03",
        "1794641195163_8907399539890196435_g2378765459336874829_3bf7764ceb4641afbc831077b5059494.jpg",
    ),
    (
        "training-photo-04",
        "1794641084257_8907399539890196435_g2378765459336874829_0b396973b576a814728df5fee7072f0b.jpg",
    ),
    (
        "training-photo-05",
        "1794641195179_8907399539890196435_g2378765459336874829_c4cc250c6e5afe0bde171edfb14a2416.jpg",
    ),
    (
        "training-photo-06",
        "1794641195193_8907399539890196435_g2378765459336874829_e372db4fc54a416c1e158ab503b4c89a.jpg",
    ),
    (
        "training-photo-07",
        "1794642333608_6445860459410375738_6445860459410375738_dce777fcee91d2a62654733d6b73f1ce.jpg",
    ),
    (
        "training-photo-08",
        "1794642333781_6445860459410375738_6445860459410375738_9f9abf804a96d7302044b88cbfb91221.jpg",
    ),
]
VIDEO_ID = "training-video-01"
VIDEO_FILENAME = "1794641124678_8907399539890196435_g2378765459336874829.mp4"


def find_training_dir() -> Path:
    for child in WORKSPACE_ROOT.iterdir():
        if child.is_dir() and unicodedata.normalize("NFC", child.name) == "Hình 20_11":
            tdir = child / "Hinhtraining"
            if tdir.is_dir():
                return tdir
    raise FileNotFoundError("Không tìm thấy 'Hình 20_11/Hinhtraining'.")


def run_cmd(cmd: list[str]) -> subprocess.CompletedProcess[str]:
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(
            f"Lệnh thất bại ({res.returncode}): {' '.join(cmd)}\n"
            f"STDOUT: {res.stdout}\nSTDERR: {res.stderr}"
        )
    return res


def save_webp_max_dim(
    im: Image.Image, out_path: Path, max_dim: int, quality: int
) -> tuple[int, int]:
    copy = im.copy()
    copy.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    copy.save(out_path, format="WEBP", quality=quality, method=6)
    return copy.size


def probe_video(video_path: Path) -> tuple[int, int, float]:
    res = run_cmd(
        [
            FFPROBE_BIN,
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height",
            "-show_entries",
            "format=duration",
            "-of",
            "json",
            str(video_path),
        ]
    )
    info = json.loads(res.stdout)
    stream = info["streams"][0]
    return (
        int(stream["width"]),
        int(stream["height"]),
        round(float(info["format"]["duration"]), 1),
    )


def convert_photos(train_dir: Path) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for item_id, filename in PHOTO_MAP:
        src = train_dir / filename
        if not src.is_file():
            raise FileNotFoundError(f"Thiếu ảnh nguồn: {src}")
        with Image.open(src) as raw:
            rgb = ImageOps.exif_transpose(raw).convert("RGB")
            full_out = FULL_DIR / f"{item_id}.webp"
            thumb_out = THUMB_DIR / f"{item_id}.webp"
            w, h = save_webp_max_dim(rgb, full_out, max_dim=1280, quality=80)
            save_webp_max_dim(rgb, thumb_out, max_dim=420, quality=76)
        results.append(
            {
                "id": item_id,
                "type": "photo",
                "src": f"/media/training/full/{item_id}.webp",
                "thumb": f"/media/training/thumb/{item_id}.webp",
                "width": w,
                "height": h,
                "fullBytes": full_out.stat().st_size,
                "thumbBytes": thumb_out.stat().st_size,
                "sourceFilename": filename,
            }
        )
    return results


def convert_video(train_dir: Path) -> dict[str, Any]:
    src = train_dir / VIDEO_FILENAME
    if not src.is_file():
        raise FileNotFoundError(f"Thiếu video nguồn: {src}")

    mp4_out = VIDEO_DIR / f"{VIDEO_ID}.mp4"
    poster_png = CACHE_DIR / f"{VIDEO_ID}_poster.png"
    poster_webp = POSTER_DIR / f"{VIDEO_ID}.webp"

    if (
        mp4_out.is_file()
        and mp4_out.stat().st_size > 0
        and poster_webp.is_file()
        and poster_webp.stat().st_size > 0
    ):
        width, height, duration_sec = probe_video(mp4_out)
        return {
            "id": VIDEO_ID,
            "type": "video",
            "src": f"/media/training/videos/{VIDEO_ID}.mp4",
            "thumb": f"/media/training/videos/posters/{VIDEO_ID}.webp",
            "width": width,
            "height": height,
            "durationSec": duration_sec,
            "mp4Bytes": mp4_out.stat().st_size,
            "posterBytes": poster_webp.stat().st_size,
            "sourceFilename": VIDEO_FILENAME,
            "reused": True,
        }

    run_cmd(
        [
            FFMPEG_BIN,
            "-y",
            "-i",
            str(src),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0?",
            "-vf",
            "scale='min(720,iw)':-2",
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-crf",
            "28",
            "-profile:v",
            "main",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-c:a",
            "aac",
            "-b:a",
            "96k",
            str(mp4_out),
        ]
    )

    width, height, duration_sec = probe_video(mp4_out)

    poster_extracted = False
    for ts in ("1.0", "0.5", "0.0"):
        proc = subprocess.run(
            [
                FFMPEG_BIN,
                "-y",
                "-ss",
                ts,
                "-i",
                str(mp4_out),
                "-frames:v",
                "1",
                str(poster_png),
            ],
            capture_output=True,
            text=True,
        )
        if proc.returncode == 0 and poster_png.is_file() and poster_png.stat().st_size > 0:
            poster_extracted = True
            break

    if not poster_extracted:
        raise RuntimeError("Không thể trích xuất poster từ training-video-01.mp4")

    with Image.open(poster_png) as p_img:
        save_webp_max_dim(p_img.convert("RGB"), poster_webp, max_dim=640, quality=78)

    return {
        "id": VIDEO_ID,
        "type": "video",
        "src": f"/media/training/videos/{VIDEO_ID}.mp4",
        "thumb": f"/media/training/videos/posters/{VIDEO_ID}.webp",
        "width": width,
        "height": height,
        "durationSec": duration_sec,
        "mp4Bytes": mp4_out.stat().st_size,
        "posterBytes": poster_webp.stat().st_size,
        "sourceFilename": VIDEO_FILENAME,
    }


def main() -> int:
    train_dir = find_training_dir()
    for folder in (CACHE_DIR, FULL_DIR, THUMB_DIR):
        if folder.exists():
            shutil.rmtree(folder)

    for folder in (CACHE_DIR, FULL_DIR, THUMB_DIR, VIDEO_DIR, POSTER_DIR):
        folder.mkdir(parents=True, exist_ok=True)

    try:
        photos = convert_photos(train_dir)
        video = convert_video(train_dir)
        total_media_bytes = sum(
            p.stat().st_size for p in MEDIA_DIR.rglob("*") if p.is_file()
        )
        train_bytes = sum(
            p.stat().st_size for p in TRAIN_MEDIA_DIR.rglob("*") if p.is_file()
        )
        if total_media_bytes > MAX_TOTAL_MEDIA_BYTES:
            raise RuntimeError(
                f"public/media vượt ngưỡng 35 MB: {total_media_bytes / (1024 * 1024):.2f} MB"
            )
        summary = {
            "photos": photos,
            "video": video,
            "trainingMediaMB": round(train_bytes / (1024 * 1024), 2),
            "totalPublicMediaMB": round(total_media_bytes / (1024 * 1024), 2),
        }
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0
    finally:
        if CACHE_DIR.exists():
            shutil.rmtree(CACHE_DIR, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
