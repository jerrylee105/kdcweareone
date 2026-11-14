#!/usr/bin/env python3
"""Worker script độc lập dùng GEMINI_API_KEY để sinh sprite xe máy Honda Dream trắng
cho Trang 3 (Chuyện nghề) theo kế hoạch đã duyệt.

Chạy trong /Users/alejandro/CODE/BTS. Xóa sạch .cache_workart/ sau khi tạo xong.
"""

from __future__ import annotations

import base64
import json
import os
import shutil
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = WORKSPACE_ROOT / ".cache_workart"
OUT_WEBP = WORKSPACE_ROOT / "public" / "workart" / "props" / "honda-dream-white.webp"
TOTAL_LIMIT_BYTES = int(1.2 * 1024 * 1024)

MODELS = ["gemini-2.5-flash-image", "gemini-3.1-flash-image"]

CANVAS_W = 220
CANVAS_H = 150
ANCHOR_BOTTOM_Y = 144

HONDA_DREAM_PROMPT = (
    "Clean 2D side-scrolling cartoon game prop illustration of a classic Vietnamese white Honda Dream II / "
    "Super Dream underbone motorbike (xe máy Honda Dream trắng huyền thoại), "
    "viewpoint STRICTLY flat 2D side profile facing STRICTLY RIGHT (front wheel and headlight pointing right, rear rack pointing left). "
    "Exact visual details: iconic crisp cream-white front leg shield (bửng yếm trắng), white body side fairing with classic slim red-and-gold retro side stripe accents, "
    "signature square chrome-trimmed headlight housing, dark handlebar grips with side mirrors, flat black/charcoal one-piece dual seat, "
    "small neat dark-gray front wire basket, polished silver chrome rear luggage rack and horizontal exhaust pipe, "
    "two perfectly round spoke wheels with black rubber tires resting level on the same horizontal ground line. "
    "Bold clean dark ink outlines (#1E293B), smooth cel-shaded game art style matching cozy indie 2D storybook games. "
    "CRITICAL ISOLATION REQUIREMENT: isolated on a 100% pure solid flat #00FF00 chroma key green background, "
    "generous solid #00FF00 green margin on all 4 sides so zero part of the motorbike touches any edge, "
    "STRICTLY NO rider, NO person, NO ground line, NO cast shadow, NO puddle, NO confetti, NO text, NO letters, NO watermark."
)


def load_gemini_api_key() -> str:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key:
        return key
    env_path = WORKSPACE_ROOT / ".env"
    if env_path.is_file():
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "GEMINI_API_KEY":
                cleaned = v.strip().strip('"').strip("'")
                if cleaned:
                    return cleaned
    return ""


def call_gemini_image(api_key: str, prompt: str, aspect_ratio: str = "4:3") -> bytes:
    payload: dict[str, Any] = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["TEXT", "IMAGE"],
            "imageConfig": {"aspectRatio": aspect_ratio},
        },
    }
    body = json.dumps(payload).encode("utf-8")

    last_err: Exception | None = None
    for model in MODELS:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        for attempt in range(3):
            req = urllib.request.Request(
                url,
                data=body,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=90) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                candidates = data.get("candidates") or []
                if not candidates:
                    raise RuntimeError(f"{model} trả candidates rỗng: {json.dumps(data)[:300]}")
                for part in candidates[0].get("content", {}).get("parts", []):
                    inline = part.get("inlineData") or part.get("inline_data")
                    if inline and inline.get("data"):
                        return base64.b64decode(inline["data"])
                raise RuntimeError(f"{model} không trả inlineData hình ảnh.")
            except urllib.error.HTTPError as err:
                err_txt = err.read().decode("utf-8", errors="replace")[:400]
                last_err = RuntimeError(f"HTTP {err.code} từ {model}: {err_txt}")
                print(f"[WARN] {last_err}", file=sys.stderr)
                if err.code in (429, 500, 502, 503, 504) and attempt < 2:
                    time.sleep(3 + attempt * 3)
                    continue
                break
            except Exception as err:  # noqa: BLE001
                last_err = err
                print(f"[WARN] Lỗi gọi {model} (lần {attempt + 1}): {err}", file=sys.stderr)
                if attempt < 2:
                    time.sleep(2 + attempt * 2)
                    continue
                break

    raise RuntimeError(f"Cả 2 model ({', '.join(MODELS)}) đều thất bại: {last_err}")


def cutout_chroma_or_white(raw_img: Image.Image) -> Image.Image:
    """Tách nền chroma xanh lá (kể cả vùng khép kín trong nan hoa bánh xe, giỏ xe, gầm xe)
    bằng global green-dominance chroma key + khử viền xanh 2px và lọc bỏ nhiễu rời."""
    rgba = raw_img.convert("RGBA")
    arr_rgba = np.array(rgba, dtype=np.uint8)
    rgb = arr_rgba[:, :, :3].astype(np.int16)
    in_alpha = arr_rgba[:, :, 3]

    if int((in_alpha < 20).sum()) > (rgb.shape[0] * rgb.shape[1] * 0.15):
        return rgba

    h, w, _ = rgb.shape
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    max_rb = np.maximum(r, b)
    green_dom = g - max_rb

    # Kiểm tra xem viền trên/dưới có phải nền xanh chroma không (bao gồm xanh đậm lẫn xanh rêu nhạt)
    border_green = (
        int(((green_dom[0, :] >= 16) & (g[0, :] >= 85)).sum())
        + int(((green_dom[-1, :] >= 16) & (g[-1, :] >= 85)).sum())
    )
    use_green = border_green > int(w * 0.7)

    if use_green:
        # Toàn bộ pixel thiên xanh lá rõ (cả bên ngoài lẫn lỗ khép kín trong nan hoa, giỏ trước, gầm xe)
        bg_mask = (g >= 72) & (green_dom >= 14)
    else:
        min_c = np.minimum(np.minimum(r, g), b)
        max_c = np.maximum(np.maximum(r, g), b)
        is_bg_cand = ((min_c >= 232) & ((max_c - min_c) <= 26)).astype(np.uint8)
        _, labels = cv2.connectedComponents(is_bg_cand, connectivity=4)
        border_labels = set(np.unique(labels[0, :]).tolist())
        border_labels.update(np.unique(labels[h - 1, :]).tolist())
        border_labels.update(np.unique(labels[:, 0]).tolist())
        border_labels.update(np.unique(labels[:, w - 1]).tolist())
        border_labels.discard(0)
        bg_mask = np.isin(labels, list(border_labels)) if border_labels else np.zeros((h, w), dtype=bool)

    alpha = np.where(bg_mask, 0.0, 255.0).astype(np.float32)

    if use_green:
        bg_u8 = bg_mask.astype(np.uint8)
        dil1 = cv2.dilate(bg_u8, np.ones((3, 3), np.uint8), iterations=1).astype(bool)
        dil2 = cv2.dilate(bg_u8, np.ones((5, 5), np.uint8), iterations=1).astype(bool)
        ring1 = dil1 & (~bg_mask)
        ring2 = dil2 & (~bg_mask) & (~ring1)

        # Despill & feather cho 2 vòng pixel sát nền xanh lá (làm sạch cả nan hoa & rổ xe)
        for ring, strength in ((ring1, 1.0), (ring2, 0.55)):
            mask_spill = ring & (green_dom > 2)
            if np.any(mask_spill):
                excess = np.clip((green_dom[mask_spill].astype(np.float32) - 2.0) / 14.0, 0.0, 1.0)
                alpha[mask_spill] = np.clip(alpha[mask_spill] * (1.0 - excess * 0.78 * strength), 0.0, 255.0)
                rgb[:, :, 1][mask_spill] = np.minimum(g[mask_spill], max_rb[mask_spill])

    # Xóa mọi mảng rời nhỏ hơn 3% diện tích vật thể chính (dẹp góc thừa hoặc vệt đứt đoạn)
    fg_bin = (alpha > 16).astype(np.uint8)
    fg_n, fg_labels, fg_stats, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
    if fg_n > 2:
        max_area = int(fg_stats[1:, cv2.CC_STAT_AREA].max())
        min_keep = max(120, int(max_area * 0.03))
        for lbl in range(1, fg_n):
            if fg_stats[lbl, cv2.CC_STAT_AREA] < min_keep:
                alpha[fg_labels == lbl] = 0.0

    rgb_u8 = np.clip(rgb, 0, 255).astype(np.uint8)
    alpha_u8 = np.clip(np.round(alpha), 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb_u8, alpha_u8]), mode="RGBA")


def normalize_prop_canvas(raw_path: Path, out_webp: Path) -> tuple[int, int, int]:
    with Image.open(raw_path) as im:
        pil_rgba = cutout_chroma_or_white(im)

    bbox = pil_rgba.getbbox()
    if bbox is None:
        raise RuntimeError("Sprite Honda Dream trống sau khi tách nền!")

    cropped = pil_rgba.crop(bbox)
    cw, ch = cropped.size
    max_w = CANVAS_W - 16
    max_h = ANCHOR_BOTTOM_Y - 12
    scale = min(max_w / max(1, cw), max_h / max(1, ch))
    nw = max(1, round(cw * scale))
    nh = max(1, round(ch * scale))

    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    paste_x = (CANVAS_W - nw) // 2
    paste_y = max(4, ANCHOR_BOTTOM_Y - nh)
    canvas.paste(resized, (paste_x, paste_y), resized)

    out_webp.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_webp, format="WEBP", quality=86, method=6)
    return nw, nh, out_webp.stat().st_size


def check_workart_size() -> int:
    workart_dir = WORKSPACE_ROOT / "public" / "workart"
    total = sum(p.stat().st_size for p in workart_dir.rglob("*") if p.is_file())
    if total > TOTAL_LIMIT_BYTES:
        raise RuntimeError(
            f"Tổng dung lượng public/workart ({total / 1024:.1f} KB) vượt ngưỡng {TOTAL_LIMIT_BYTES / 1024:.1f} KB"
        )
    return total


def main() -> int:
    api_key = load_gemini_api_key()
    if not api_key:
        print("Không tìm thấy GEMINI_API_KEY trong env hoặc .env", file=sys.stderr)
        return 1

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    raw_path = CACHE_DIR / "honda-dream-raw.png"

    try:
        print("-> Đang gọi Gemini tạo hình xe máy Honda Dream trắng...")
        img_bytes = call_gemini_image(api_key, HONDA_DREAM_PROMPT, aspect_ratio="4:3")
        raw_path.write_bytes(img_bytes)

        nw, nh, out_bytes = normalize_prop_canvas(raw_path, OUT_WEBP)
        total_bytes = check_workart_size()
        print(
            f"OK: {OUT_WEBP} ({nw}x{nh} trên canvas {CANVAS_W}x{CANVAS_H}, "
            f"{out_bytes / 1024:.1f} KB). Tổng public/workart = {total_bytes / 1024:.1f} KB"
        )
        return 0
    finally:
        if CACHE_DIR.exists():
            shutil.rmtree(CACHE_DIR, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
