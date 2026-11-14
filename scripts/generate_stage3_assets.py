#!/usr/bin/env python3
"""Worker script độc lập dùng GEMINI_API_KEY để thiết kế lại nền lớp học Stage 3
theo đúng tỉ lệ nhân vật (Cutaway Medium-Close Classroom) và sinh bộ sprite 6 học sinh
(tư thế ngồi ngay ngắn vào bàn + giơ tay phát biểu) tách nền trong suốt.

Chạy trong /Users/alejandro/CODE/BTS. Tự động xóa .cache_workart/ sau khi hoàn thành.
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
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image, ImageOps

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = WORKSPACE_ROOT / ".cache_workart"
WORKART_DIR = WORKSPACE_ROOT / "public" / "workart"
BG_DIR = WORKART_DIR / "bg"
PROPS_DIR = WORKART_DIR / "props"
REF_BG_WEBP = BG_DIR / "stage1-hub.webp"
REF_CHAR_WEBP = WORKART_DIR / "char" / "male-kdc.webp"

MODELS = ["gemini-2.5-flash-image", "gemini-3.1-flash-image"]
TOTAL_LIMIT_BYTES = int(1.2 * 1024 * 1024)

BG_OUT_WEBP = BG_DIR / "stage3-classroom.webp"
BG_W = 1280
BG_H = 720

STUDENT_CANVAS_W = 200
STUDENT_CANVAS_H = 230
STUDENT_ANCHOR_BOTTOM_Y = 224
SIT_TARGET_H = 160

STAGE3_BG_PROMPT = (
    "Use the attached reference image STRICTLY for its cozy 2D storybook hand-painted brush style, "
    "warm terracotta orange & cream palette (#FFF7ED, #F4702F), and clean flat horizontal ground perspective "
    "(STRICTLY DO NOT copy its tall gymnasium-scale walls or electronics shelves). "
    "Paint a MEDIUM-CLOSE SCALE 2D SIDE-SCROLLING CUTAWAY CLASSROOM INTERIOR SCENE in 16:9 widescreen "
    "where a human teacher sprite of ~28-32% viewport height matches real-life architectural proportions (NO oversized giant room) "
    "and STRICTLY NO door, NO doorway, NO archway, NO hallway opening on the left, center, or right wall: "
    "(1) UPPER SKY & LOW ROOFLINE ZONE (STRICTLY TOP 0% to 28% height): Clear bright cheerful morning pale sky, "
    "soft pastel clouds, and warm sunlit green tree leaves peeking above a cozy flat terracotta tiled classroom roof eave running cleanly across at y = 24% to 28%. "
    "Keep the top sky band airy, low-contrast, and completely uncluttered so a floating gallery carousel reads cleanly over it. "
    "(2) COZY HUMAN-SCALE CLASSROOM INTERIOR (y = 28% to 88%): Low cozy ceiling beam right under y = 28%, continuous warm cream upper wall "
    "with seamless light-oak lower wood paneling (wainscoting) running uninterrupted from x = 0% to 100% down to y = 88% (ZERO doors anywhere!). "
    "On the LEFT wall (x = 3% to 21%, top at y = 36%, bottom at y = 63%), paint a cozy sunny classroom window letting gentle morning light in above continuous wood wainscoting (y = 63% to 88%). "
    "Across the CENTER wall (x = 26% to 78%, top at y = 38%, wooden chalk ledge at y = 68%), paint a cozy clean matte green chalkboard framed in warm oak wood "
    "with tiny festive colorful paper bunting triangles tucked lightly near the ceiling beam (y = 29% to 34%). "
    "On the RIGHT wall (x = 82% to 98%, top at y = 36%, bottom at y = 63%), paint a matching sunny classroom window above continuous wood wainscoting (y = 63% to 88%). "
    "(3) FLAT GROUND FLOOR (bottom 12% height, y = 88% to 100%, edge-to-edge): warm smooth oak wood plank classroom floor (y = 88% to 95%) "
    "resting atop a clean dark slate foundation border strip (y = 95% to 100%). "
    "STRICTLY NO doors, NO doorways, NO people, NO students, NO teacher, NO desks, NO chairs, NO tablets, NO readable text, NO letters, NO numbers, NO watermarks, ZERO borders."
)

STUDENTS: list[dict[str, str]] = [
    {
        "id": "stage3-student-1",
        "desc": "cute cheerful Vietnamese primary school boy with neat short dark hair and round thin-frame glasses, bright curious eyes",
        "pose_sit": "sitting upright and attentive facing three-quarter LEFT toward the teacher, both hands placed neatly on top of the desk",
        "pose_raise": "the EXACT SAME boy wearing glasses at the EXACT SAME desk position and camera zoom, smiling eagerly and raising his right arm high overhead to ask a question while his left hand rests on the desk",
    },
    {
        "id": "stage3-student-2",
        "desc": "cute cheerful Vietnamese primary school girl with twin braided pigtails tied with small orange hairpins and warm smile",
        "pose_sit": "sitting upright and polite facing three-quarter LEFT toward the teacher, both hands placed neatly on top of the desk",
        "pose_raise": "the EXACT SAME girl with twin pigtails at the EXACT SAME desk position and camera zoom, raising one hand politely high overhead with a curious expression while seated",
    },
    {
        "id": "stage3-student-3",
        "desc": "cute bright Vietnamese primary school girl with shoulder-length bob hair and a small orange clip bow on the side",
        "pose_sit": "sitting upright and focused facing three-quarter LEFT toward the teacher, both hands resting neatly on the desk",
        "pose_raise": "the EXACT SAME girl with bob hair and bow at the EXACT SAME desk position and camera zoom, raising her right hand briskly high above her shoulder to ask a question while seated",
    },
    {
        "id": "stage3-student-4",
        "desc": "cute energetic Vietnamese primary school boy with sporty short spiky-neat dark hair and bright sparkling eyes",
        "pose_sit": "sitting upright and eager facing three-quarter LEFT toward the teacher, both hands folded neatly on top of the desk",
        "pose_raise": "the EXACT SAME boy with sporty hair at the EXACT SAME desk position and camera zoom, leaning slightly with excitement and raising one arm high overhead while seated",
    },
    {
        "id": "stage3-student-5",
        "desc": "cute cheerful Vietnamese primary school girl with a high neat ponytail and warm happy smile",
        "pose_sit": "sitting upright and attentive facing three-quarter LEFT toward the teacher, hands placed neatly on the wooden desk",
        "pose_raise": "the EXACT SAME girl with ponytail at the EXACT SAME desk position and camera zoom, beaming joyfully and raising one hand high in enthusiastic celebration while seated",
    },
    {
        "id": "stage3-student-6",
        "desc": "cute friendly Vietnamese primary school boy with round cheeks, side-parted dark hair, and cheerful grin",
        "pose_sit": "sitting upright and polite facing three-quarter LEFT toward the teacher, both hands resting neatly on the desk",
        "pose_raise": "the EXACT SAME round-cheeked boy at the EXACT SAME desk position and camera zoom, smiling broadly and raising one hand high in joyful cheers while seated",
    },
]

STUDENT_STYLE_PREFIX = (
    "Match the attached character reference image STRICTLY in 2D cel-shaded cartoon style, warm skin tone, "
    "bold clean dark ink outlines (#1E293B), friendly eye style, and proportions. "
    "Single Vietnamese elementary school student seated neatly at an individual modern light-oak wooden school desk with compact dark metal legs and chair back. "
    "Student wears a crisp white collared short-sleeve school shirt (#FFFFFF), neatly tied red pioneer scarf (khăn quàng đỏ #EF4444), and dark navy trousers/skirt. "
    "Sitting flat on top of the wooden desk is a sleek silver-gray tablet computer turned off (dark slate-blue glass screen #1E293B). "
    "CRITICAL COLOR & ISOLATION RULE: Use ZERO green tones anywhere on the student, hair, scarf, shirt, desk, chair, or tablet! "
    "Render the single student+desk assembly completely isolated on a 100% pure flat solid #00FF00 chroma key green background, "
    "with generous solid #00FF00 green padding on ALL 4 sides so no part of the desk legs, hair, or raised hand touches the border. "
    "NO floor slab, NO cast shadow, NO extra furniture, NO text, NO watermark."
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


def call_gemini_image(
    api_key: str,
    prompt: str,
    aspect_ratio: str,
    ref_png_path: Path | None = None,
) -> bytes:
    parts: list[dict[str, Any]] = []
    if ref_png_path is not None:
        if not ref_png_path.is_file():
            raise FileNotFoundError(f"Thiếu ảnh tham chiếu: {ref_png_path}")
        ref_b64 = base64.b64encode(ref_png_path.read_bytes()).decode("ascii")
        parts.append({"inlineData": {"mimeType": "image/png", "data": ref_b64}})
    parts.append({"text": prompt})

    payload: dict[str, Any] = {
        "contents": [{"role": "user", "parts": parts}],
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
                with urllib.request.urlopen(req, timeout=110) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                candidates = data.get("candidates") or []
                if not candidates:
                    raise RuntimeError(f"{model} trả candidates rỗng: {json.dumps(data)[:260]}")
                for part in candidates[0].get("content", {}).get("parts", []):
                    inline = part.get("inlineData") or part.get("inline_data")
                    if inline and inline.get("data"):
                        return base64.b64decode(inline["data"])
                raise RuntimeError(f"{model} không trả inlineData hình ảnh.")
            except urllib.error.HTTPError as err:
                err_txt = err.read().decode("utf-8", errors="replace")[:360]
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

    raise RuntimeError(f"Cả 2 model đều thất bại: {last_err}")


def save_webp_on_white(webp_path: Path, out_png: Path, size: int = 512) -> None:
    with Image.open(webp_path) as im:
        rgba = im.convert("RGBA")
        bbox = rgba.getbbox()
        if bbox:
            rgba = rgba.crop(bbox)
        max_inner = int(size * 0.84)
        scale = min(max_inner / max(1, rgba.width), max_inner / max(1, rgba.height))
        nw = max(1, round(rgba.width * scale))
        nh = max(1, round(rgba.height * scale))
        resized = rgba.resize((nw, nh), Image.Resampling.LANCZOS)
        bg = Image.new("RGBA", (size, size), (255, 255, 255, 255))
        bg.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
        out_png.parent.mkdir(parents=True, exist_ok=True)
        bg.convert("RGB").save(out_png, format="PNG")


def cutout_student_chroma(raw_img: Image.Image) -> Image.Image:
    """Tách nền chroma #00FF00 (hoặc nền trắng nếu fallback) và khử viền xanh 2 vòng pixel."""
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

    border_green = (
        int(((green_dom[0, :] >= 16) & (g[0, :] >= 85)).sum())
        + int(((green_dom[-1, :] >= 16) & (g[-1, :] >= 85)).sum())
    )
    use_green = border_green > int(w * 0.65)

    if use_green:
        bg_mask = (g >= 72) & (green_dom >= 14)
    else:
        min_c = np.minimum(np.minimum(r, g), b)
        max_c = np.maximum(np.maximum(r, g), b)
        is_white = ((min_c >= 232) & ((max_c - min_c) <= 26)).astype(np.uint8)
        _, labels = cv2.connectedComponents(is_white, connectivity=4)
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
        for ring, strength in ((ring1, 1.0), (ring2, 0.55)):
            mask_spill = ring & (green_dom > 2)
            if np.any(mask_spill):
                excess = np.clip((green_dom[mask_spill].astype(np.float32) - 2.0) / 14.0, 0.0, 1.0)
                alpha[mask_spill] = np.clip(alpha[mask_spill] * (1.0 - excess * 0.8 * strength), 0.0, 255.0)
                rgb[:, :, 1][mask_spill] = np.minimum(g[mask_spill], max_rb[mask_spill])

    fg_bin = (alpha > 16).astype(np.uint8)
    fg_n, fg_labels, fg_stats, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
    if fg_n > 2:
        max_area = int(fg_stats[1:, cv2.CC_STAT_AREA].max())
        min_keep = max(80, int(max_area * 0.015))
        for lbl in range(1, fg_n):
            if fg_stats[lbl, cv2.CC_STAT_AREA] < min_keep:
                alpha[fg_labels == lbl] = 0.0

    rgb_u8 = np.clip(rgb, 0, 255).astype(np.uint8)
    alpha_u8 = np.clip(np.round(alpha), 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb_u8, alpha_u8]), mode="RGBA")


def measure_desk_width(cropped_rgba: Image.Image) -> float:
    """Đo bề rộng cụm bàn học ở 36% đáy sprite để giữ nguyên kích thước bàn giữa sit và raise."""
    arr = np.array(cropped_rgba.getchannel("A")) > 24
    h, _ = arr.shape
    low_slice = arr[int(h * 0.64) :, :]
    _, xs = np.where(low_slice)
    if len(xs) < 10:
        return float(cropped_rgba.width)
    return float(xs.max() - xs.min() + 1)


def normalize_student_pair(
    sit_raw: Path,
    raise_raw: Path,
    out_sit_webp: Path,
    out_raise_webp: Path,
) -> tuple[int, int]:
    with Image.open(sit_raw) as im:
        sit_rgba = cutout_student_chroma(im)
    with Image.open(raise_raw) as im:
        raise_rgba = cutout_student_chroma(im)

    sit_bbox = sit_rgba.getbbox()
    raise_bbox = raise_rgba.getbbox()
    if sit_bbox is None or raise_bbox is None:
        raise RuntimeError(f"Sprite trống sau tách nền: {sit_raw.name}")

    sit_crop = sit_rgba.crop(sit_bbox)
    raise_crop = raise_rgba.crop(raise_bbox)

    max_w = STUDENT_CANVAS_W - 14
    sit_scale = min(SIT_TARGET_H / max(1, sit_crop.height), max_w / max(1, sit_crop.width))

    sit_desk_raw_w = measure_desk_width(sit_crop)
    raise_desk_raw_w = measure_desk_width(raise_crop)
    desk_target_px = sit_desk_raw_w * sit_scale
    raise_scale = desk_target_px / max(1.0, raise_desk_raw_w)

    # Giới hạn nhẹ nếu bàn tay giơ lên quá cao làm vượt canvas (đảm bảo không cắt ngón tay)
    max_raise_h = STUDENT_ANCHOR_BOTTOM_Y - 6
    if raise_crop.height * raise_scale > max_raise_h or raise_crop.width * raise_scale > max_w:
        raise_scale = min(raise_scale, max_raise_h / raise_crop.height, max_w / raise_crop.width)

    def place_on_canvas(cropped: Image.Image, scale: float, out_webp: Path) -> int:
        nw = max(1, round(cropped.width * scale))
        nh = max(1, round(cropped.height * scale))
        resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (STUDENT_CANVAS_W, STUDENT_CANVAS_H), (0, 0, 0, 0))
        paste_x = max(4, (STUDENT_CANVAS_W - nw) // 2)
        paste_y = max(4, STUDENT_ANCHOR_BOTTOM_Y - nh)
        canvas.paste(resized, (paste_x, paste_y), resized)
        out_webp.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(out_webp, format="WEBP", quality=80, method=6)
        return out_webp.stat().st_size

    s_bytes = place_on_canvas(sit_crop, sit_scale, out_sit_webp)
    r_bytes = place_on_canvas(raise_crop, raise_scale, out_raise_webp)
    return s_bytes, r_bytes


def generate_background(api_key: str) -> int:
    ref_bg_png = CACHE_DIR / "ref-stage1-hub.png"
    with Image.open(REF_BG_WEBP) as im:
        im.convert("RGB").save(ref_bg_png, format="PNG")

    print("-> Đang gọi Gemini thiết kế lại nền lớp học tỉ lệ vừa vặn...")
    bg_bytes = call_gemini_image(api_key, STAGE3_BG_PROMPT, aspect_ratio="16:9", ref_png_path=ref_bg_png)
    raw_bg_png = CACHE_DIR / "stage3-classroom-raw.png"
    raw_bg_png.write_bytes(bg_bytes)

    with Image.open(raw_bg_png) as im:
        fitted = ImageOps.fit(im.convert("RGB"), (BG_W, BG_H), method=Image.Resampling.LANCZOS)
        BG_OUT_WEBP.parent.mkdir(parents=True, exist_ok=True)
        fitted.save(BG_OUT_WEBP, format="WEBP", quality=78, method=6)
    size_bytes = BG_OUT_WEBP.stat().st_size
    print(f"OK BG: {BG_OUT_WEBP.name} ({BG_W}x{BG_H}, {size_bytes / 1024:.1f} KB)")
    return size_bytes


def generate_one_student(api_key: str, char_ref_png: Path, spec: dict[str, str]) -> tuple[str, int, int]:
    sid = spec["id"]
    sit_prompt = (
        f"{STUDENT_STYLE_PREFIX} Character: {spec['desc']}. "
        f"Pose: {spec['pose_sit']}."
    )
    sit_bytes = call_gemini_image(api_key, sit_prompt, aspect_ratio="1:1", ref_png_path=char_ref_png)
    sit_raw = CACHE_DIR / f"{sid}-sit-raw.png"
    sit_raw.write_bytes(sit_bytes)

    # Dùng chính ảnh sit làm tham chiếu để giữ y nguyên khuôn mặt, bàn gỗ, đồng phục khi giơ tay
    raise_prompt = (
        f"{STUDENT_STYLE_PREFIX} Character: {spec['desc']}. "
        f"Pose based STRICTLY on the attached image of this same student: {spec['pose_raise']}."
    )
    raise_bytes = call_gemini_image(api_key, raise_prompt, aspect_ratio="1:1", ref_png_path=sit_raw)
    raise_raw = CACHE_DIR / f"{sid}-raise-raw.png"
    raise_raw.write_bytes(raise_bytes)

    out_sit = PROPS_DIR / f"{sid}-sit.webp"
    out_raise = PROPS_DIR / f"{sid}-raise.webp"
    s_b, r_b = normalize_student_pair(sit_raw, raise_raw, out_sit, out_raise)
    return sid, s_b, r_b


def check_workart_size() -> int:
    total = sum(p.stat().st_size for p in WORKART_DIR.rglob("*") if p.is_file())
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

    bg_only = "--bg-only" in sys.argv
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    try:
        if bg_only:
            generate_background(api_key)
        else:
            char_ref_png = CACHE_DIR / "ref-male-kdc.png"
            save_webp_on_white(REF_CHAR_WEBP, char_ref_png)
            with ThreadPoolExecutor(max_workers=4) as pool:
                bg_future = pool.submit(generate_background, api_key)
                student_futures = [
                    pool.submit(generate_one_student, api_key, char_ref_png, spec)
                    for spec in STUDENTS
                ]
                bg_future.result()
                for fut in as_completed(student_futures):
                    sid, s_b, r_b = fut.result()
                    print(
                        f"OK {sid}: sit={s_b / 1024:.1f} KB, raise={r_b / 1024:.1f} KB"
                    )

        total = check_workart_size()
        print(f"HOÀN TẤT! Tổng dung lượng public/workart = {total / 1024:.1f} KB (< 1228.8 KB)")
        return 0
    finally:
        if CACHE_DIR.exists():
            shutil.rmtree(CACHE_DIR, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
