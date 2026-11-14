#!/usr/bin/env python3
"""Chuyển đổi và tối ưu toàn bộ tài nguyên ảnh/video cho Báo Tường Số KDC Education.

Quy tắc an toàn workspace:
- Chỉ đọc từ thư mục gốc workspace (Hình 20_11/ và kdc_logo_orange.png), giữ nguyên bản gốc.
- File tạm chỉ lưu trong .cache_media/ thuộc workspace và được xóa sạch khi hoàn tất.
- Xuất toàn bộ media đã nén sang public/media/ và tạo scripts/media_manifest.json.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path
from typing import Any

from PIL import Image, ImageOps

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = WORKSPACE_ROOT / ".cache_media"
PUBLIC_DIR = WORKSPACE_ROOT / "public"
MEDIA_DIR = PUBLIC_DIR / "media"
PHOTOS_FULL_DIR = MEDIA_DIR / "photos" / "full"
PHOTOS_THUMB_DIR = MEDIA_DIR / "photos" / "thumb"
VIDEOS_DIR = MEDIA_DIR / "videos"
VIDEOS_POSTER_DIR = VIDEOS_DIR / "posters"
MANIFEST_PATH = WORKSPACE_ROOT / "scripts" / "media_manifest.json"

SIPS_BIN = "/usr/bin/sips"
FFMPEG_BIN = "/opt/homebrew/bin/ffmpeg"
FFPROBE_BIN = "/opt/homebrew/bin/ffprobe"

PHOTO_EXTS = {".jpg", ".jpeg", ".heic", ".dng"}
SIPS_EXTS = {".heic", ".dng"}
VIDEO_EXTS = {".mov"}

MAX_TOTAL_MEDIA_BYTES = 35 * 1024 * 1024
MAX_LOGO_BYTES = 15_000


def find_source_dir() -> Path:
    for child in WORKSPACE_ROOT.iterdir():
        if child.is_dir() and unicodedata.normalize("NFC", child.name) == "Hình 20_11":
            return child
    raise FileNotFoundError("Không tìm thấy thư mục 'Hình 20_11' trong workspace.")


def run_cmd(cmd: list[str]) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(
            f"Lệnh thất bại ({result.returncode}): {' '.join(cmd)}\n"
            f"STDOUT: {result.stdout}\nSTDERR: {result.stderr}"
        )
    return result


def convert_logo() -> dict[str, Any]:
    logo_src = WORKSPACE_ROOT / "kdc_logo_orange.png"
    if not logo_src.is_file():
        raise FileNotFoundError(f"Không tìm thấy logo gốc: {logo_src}")

    logo_out = PUBLIC_DIR / "kdc_logo_orange.webp"
    with Image.open(logo_src) as im:
        rgba = im.convert("RGBA")
        target_w = 360
        target_h = round(rgba.height * target_w / rgba.width)
        resized = rgba.resize((target_w, target_h), Image.Resampling.LANCZOS)
        chosen_q = (90, 100)
        for q, aq in ((90, 100), (90, 80), (85, 80), (82, 80), (78, 78), (75, 75)):
            resized.save(logo_out, format="WEBP", quality=q, alpha_quality=aq, method=6)
            chosen_q = (q, aq)
            if logo_out.stat().st_size < MAX_LOGO_BYTES:
                break

    size_bytes = logo_out.stat().st_size
    if size_bytes >= MAX_LOGO_BYTES:
        raise RuntimeError(
            f"Logo {logo_out.name} vượt ngưỡng 15 KB ({size_bytes} bytes)."
        )
    print(
        f"[LOGO] {logo_out.relative_to(WORKSPACE_ROOT)} -> {target_w}x{target_h}, "
        f"q={chosen_q}, {size_bytes} bytes ({size_bytes / 1024:.2f} KB)"
    )
    return {"path": "/kdc_logo_orange.webp", "width": target_w, "height": target_h, "bytes": size_bytes}


def save_webp_max_dim(im: Image.Image, out_path: Path, max_dim: int, quality: int) -> tuple[int, int]:
    copy = im.copy()
    copy.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    copy.save(out_path, format="WEBP", quality=quality, method=6)
    return copy.size


def convert_photo(src_path: Path, item_id: str) -> dict[str, Any]:
    ext = src_path.suffix.lower()
    if ext in SIPS_EXTS:
        tmp_jpg = CACHE_DIR / f"{item_id}.jpg"
        run_cmd([SIPS_BIN, "-s", "format", "jpeg", str(src_path), "--out", str(tmp_jpg)])
        open_path = tmp_jpg
    else:
        open_path = src_path

    with Image.open(open_path) as raw:
        transposed = ImageOps.exif_transpose(raw)
        rgb = transposed.convert("RGB")
        full_out = PHOTOS_FULL_DIR / f"{item_id}.webp"
        thumb_out = PHOTOS_THUMB_DIR / f"{item_id}.webp"
        full_w, full_h = save_webp_max_dim(rgb, full_out, max_dim=1280, quality=78)
        save_webp_max_dim(rgb, thumb_out, max_dim=420, quality=72)

    print(
        f"[PHOTO] {item_id} <- {src_path.name} | {full_w}x{full_h} | "
        f"full={full_out.stat().st_size // 1024}KB, thumb={thumb_out.stat().st_size // 1024}KB"
    )
    return {
        "id": item_id,
        "type": "photo",
        "src": f"/media/photos/full/{item_id}.webp",
        "thumb": f"/media/photos/thumb/{item_id}.webp",
        "width": full_w,
        "height": full_h,
        "sourceFilename": unicodedata.normalize("NFC", src_path.name),
    }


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
    width = int(stream["width"])
    height = int(stream["height"])
    duration_sec = round(float(info["format"]["duration"]), 1)
    return width, height, duration_sec


def convert_video(src_path: Path, item_id: str) -> dict[str, Any]:
    mp4_out = VIDEOS_DIR / f"{item_id}.mp4"
    poster_png = CACHE_DIR / f"{item_id}_poster.png"
    poster_webp = VIDEOS_POSTER_DIR / f"{item_id}.webp"

    run_cmd(
        [
            FFMPEG_BIN,
            "-y",
            "-i",
            str(src_path),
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

    # Trích xuất khung hình poster ở 0.5s (fallback về 0.0s nếu video quá ngắn hoặc lỗi seek)
    seek_time = "0.5" if duration_sec >= 0.6 else "0.0"
    poster_extracted = False
    for ts in (seek_time, "0.0"):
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
        raise RuntimeError(f"Không trích xuất được poster cho video {src_path.name}")

    with Image.open(poster_png) as p_img:
        rgb = p_img.convert("RGB")
        save_webp_max_dim(rgb, poster_webp, max_dim=480, quality=74)

    print(
        f"[VIDEO] {item_id} <- {src_path.name} | {width}x{height} ({duration_sec}s) | "
        f"mp4={mp4_out.stat().st_size / (1024 * 1024):.2f}MB, poster={poster_webp.stat().st_size // 1024}KB"
    )
    return {
        "id": item_id,
        "type": "video",
        "src": f"/media/videos/{item_id}.mp4",
        "thumb": f"/media/videos/posters/{item_id}.webp",
        "width": width,
        "height": height,
        "durationSec": duration_sec,
        "sourceFilename": unicodedata.normalize("NFC", src_path.name),
    }


def dir_size_bytes(path: Path) -> int:
    return sum(p.stat().st_size for p in path.rglob("*") if p.is_file())


def main() -> int:
    src_dir = find_source_dir()

    # Dọn và tạo lại thư mục đích sạch sẽ
    if MEDIA_DIR.exists():
        shutil.rmtree(MEDIA_DIR)
    if CACHE_DIR.exists():
        shutil.rmtree(CACHE_DIR)

    for folder in (CACHE_DIR, PHOTOS_FULL_DIR, PHOTOS_THUMB_DIR, VIDEOS_DIR, VIDEOS_POSTER_DIR):
        folder.mkdir(parents=True, exist_ok=True)

    try:
        logo_meta = convert_logo()

        all_files = [
            p for p in src_dir.iterdir()
            if p.is_file() and not p.name.startswith(".")
        ]
        photos = sorted(
            [p for p in all_files if p.suffix.lower() in PHOTO_EXTS],
            key=lambda p: unicodedata.normalize("NFC", p.name).lower(),
        )
        videos = sorted(
            [p for p in all_files if p.suffix.lower() in VIDEO_EXTS],
            key=lambda p: unicodedata.normalize("NFC", p.name).lower(),
        )
        others = [
            p for p in all_files
            if p.suffix.lower() not in (PHOTO_EXTS | VIDEO_EXTS)
        ]
        if others:
            raise RuntimeError(f"Phát hiện file chưa hỗ trợ: {[p.name for p in others]}")

        print(f"Tìm thấy {len(photos)} ảnh và {len(videos)} video trong '{src_dir.name}'.")

        items: list[dict[str, Any]] = []
        for idx, p in enumerate(photos, start=1):
            items.append(convert_photo(p, f"photo-{idx:02d}"))
        for idx, v in enumerate(videos, start=1):
            items.append(convert_video(v, f"video-{idx:02d}"))

        total_bytes = dir_size_bytes(MEDIA_DIR)
        total_mb = total_bytes / (1024 * 1024)
        print(f"[SUMMARY] Tổng dung lượng public/media/: {total_mb:.2f} MB ({total_bytes} bytes)")

        if total_bytes > MAX_TOTAL_MEDIA_BYTES:
            raise RuntimeError(
                f"Tổng dung lượng public/media/ vượt quá giới hạn 35 MB: {total_mb:.2f} MB"
            )

        manifest = {
            "logo": logo_meta,
            "counts": {
                "photos": len(photos),
                "videos": len(videos),
                "total": len(items),
            },
            "totalMediaBytes": total_bytes,
            "totalMediaMB": round(total_mb, 2),
            "items": items,
        }
        MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[DONE] Đã ghi manifest vào {MANIFEST_PATH.relative_to(WORKSPACE_ROOT)}")
        return 0
    finally:
        if CACHE_DIR.exists():
            shutil.rmtree(CACHE_DIR, ignore_errors=True)
            print("[CLEANUP] Đã xóa .cache_media/")


if __name__ == "__main__":
    sys.exit(main())
