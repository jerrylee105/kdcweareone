#!/usr/bin/env python3
"""Worker script độc lập dùng GEMINI_API_KEY để sinh lại nền Stage 2 (Tối -> Mưa -> Sáng)
và 4 sprite nhân vật mới cho Trang 3 (Chuyện nghề): hái sao đeo ba lô & reo mừng tới đúng trường.

Chạy trong /Users/alejandro/CODE/BTS. Mọi file tạm nằm trong .cache_workart/ và cần xóa sau khi kiểm tra.
"""

from __future__ import annotations

import argparse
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
from PIL import Image, ImageOps

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = WORKSPACE_ROOT / ".cache_workart"
WORKART_DIR = WORKSPACE_ROOT / "public" / "workart"
CHAR_DIR = WORKART_DIR / "char"
BG_DIR = WORKART_DIR / "bg"

MODELS = ["gemini-2.5-flash-image", "gemini-3.1-flash-image"]
TOTAL_LIMIT_BYTES = int(1.2 * 1024 * 1024)  # <= 1.2 MB

CANVAS_W = 320
CANVAS_H = 360
GROUND_ANCHOR_Y = 352
MAX_SPRITE_W = 304

SPRITE_ISOLATION_SUFFIX = (
    "isolated on pure solid flat #FFFFFF white background, bold clean dark ink outlines (#1E293B), "
    "generous pure white margin on all 4 sides so nothing is clipped or touches image edges, "
    "NO background scenery, NO floor shadow blob, NO ground line, NO confetti, NO stars outside character, NO watermark, NO text, NO letters"
)

STAGE2_BG_PROMPT = (
    "Use the attached reference image STRICTLY for its lush hand-painted 2D side-scrolling platformer game brush style, "
    "soft painterly lighting, clean warm terracotta-and-navy palette, and the exact height & perspective of its flat horizontal ground rail along the bottom 10% "
    "(STRICTLY DO NOT copy the indoor classroom walls, smartboard, or arched doors from the reference — paint a brand-new OUTDOOR panoramic day-progression scene). "
    "Full-bleed 16:9 side-scrolling 2D game background artwork with ZERO black letterbox bars, ZERO borders, NO people, NO characters, NO vehicles, NO text, NO letters, NO numbers, NO speech bubbles. "
    "The sky and atmosphere MUST progress STRICTLY FROM DARK NIGHT ON THE LEFT -> RAINY COMMUTE IN THE MIDDLE -> BRIGHT SUNNY MORNING ON THE RIGHT: "
    "(1) LEFT ZONE (x = 0% to 32% — 'Đêm cày giáo án' / Night Preparation): Deep indigo-navy starry night sky speckled with gentle twinkling tiny stars; leave the upper-left sky (y = 14% to 55%) calm and uncluttered. "
    "Tucked warmly in the midground behind the sidewalk on the lower-left (x = 4% to 24%, well behind foreground walkway) sits a cozy wooden desk nook under a warm amber-orange glowing desk lamp with an open softly glowing laptop (NO readable text on screen), framed softly by dark night foliage; "
    "(2) MIDDLE ZONE (x = 32% to 75% — 'Đường mưa đi dạy' / Rainy Morning Commute): Smooth atmospheric gradient transitioning from deep twilight clouds into soft cool slate-blue overcast rain clouds with delicate slanted painterly rain streaks. "
    "Distant low city silhouettes, lush green roadside trees, and gentle winding suburban avenue fading softly into atmospheric mist — keep the middle sky/midground band (y = 20% to 68%) airy, soft, and low-contrast so a 5-school route diagram overlay reads effortlessly on top; "
    "(3) RIGHT ZONE (x = 75% to 100% — 'Bình minh tới đúng trường' / Bright Sunny Arrival): Rain clouds part completely into a radiant golden-peach sunrise and bright cheerful morning sky with warm sunlight beams. "
    "On the far-right midground (x = 82% to 100%), a cheerful modern Vietnamese schoolyard gate and sunlit cream-and-terracotta-orange (#F4702F) school facade nestled among bright green sunlit trees to connect naturally toward a bright classroom stage; "
    "(4) CONTINUOUS FLAT GROUND RAIL (strictly bottom 10% height edge-to-edge from x = 0% to 100%): a flat, level paved pedestrian walkway curb strip (~4% to 10% up from bottom) resting atop a dark cobblestone/earth foundation base (~0% to 4% up from bottom), uninterrupted from left edge to right edge."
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

    payload = {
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


def save_rgba_on_white_square(rgba_img: Image.Image, out_png: Path, size: int = 512) -> None:
    rgba = rgba_img.convert("RGBA")
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    max_inner = int(size * 0.84)
    scale = min(max_inner / max(1, rgba.width), max_inner / max(1, rgba.height))
    nw = max(1, round(rgba.width * scale))
    nh = max(1, round(rgba.height * scale))
    resized = rgba.resize((nw, nh), Image.Resampling.LANCZOS)
    bg = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    ox = (size - nw) // 2
    oy = (size - nh) // 2
    bg.paste(resized, (ox, oy), resized)
    out_png.parent.mkdir(parents=True, exist_ok=True)
    bg.convert("RGB").save(out_png, format="PNG")


def cutout_rgba_pil(raw_img: Image.Image) -> Image.Image:
    """Cắt nền trắng thuần bằng BFS 4-connected từ 4 viền + khử quầng anti-halo 1-2px + lọc nhiễu."""
    rgba_in = raw_img.convert("RGBA")
    arr_rgba = np.array(rgba_in, dtype=np.uint8)
    arr = arr_rgba[:, :, :3]
    in_alpha = arr_rgba[:, :, 3]

    already_transparent = int((in_alpha < 20).sum()) > (arr.shape[0] * arr.shape[1] * 0.1)
    if already_transparent:
        alpha = in_alpha.astype(np.float32)
    else:
        h, w, _ = arr.shape
        min_c = arr.min(axis=2)
        max_c = arr.max(axis=2)
        is_white_neutral = ((min_c >= 232) & ((max_c - min_c) <= 26)).astype(np.uint8)

        _, labels = cv2.connectedComponents(is_white_neutral, connectivity=4)
        border_labels = set(np.unique(labels[0, :]).tolist())
        border_labels.update(np.unique(labels[h - 1, :]).tolist())
        border_labels.update(np.unique(labels[:, 0]).tolist())
        border_labels.update(np.unique(labels[:, w - 1]).tolist())
        border_labels.discard(0)

        if border_labels:
            bg_mask = np.isin(labels, list(border_labels))
        else:
            bg_mask = np.zeros((h, w), dtype=bool)

        alpha = np.where(bg_mask, 0.0, 255.0).astype(np.float32)

        bg_u8 = bg_mask.astype(np.uint8)
        dil1 = cv2.dilate(bg_u8, np.ones((3, 3), np.uint8), iterations=1).astype(bool)
        dil2 = cv2.dilate(bg_u8, np.ones((5, 5), np.uint8), iterations=1).astype(bool)
        ring1 = dil1 & (~bg_mask)
        ring2 = dil2 & (~bg_mask) & (~ring1)

        halo1 = ring1 & (min_c >= 225)
        halo2 = ring2 & (min_c >= 225)
        if np.any(halo1):
            whiteness1 = np.clip((min_c[halo1].astype(np.float32) - 225.0) / 30.0, 0.0, 1.0)
            alpha[halo1] = (1.0 - whiteness1) * 145.0
        if np.any(halo2):
            whiteness2 = np.clip((min_c[halo2].astype(np.float32) - 225.0) / 30.0, 0.0, 1.0)
            alpha[halo2] = (1.0 - whiteness2 * 0.65) * 255.0

    fg_bin = (alpha > 12).astype(np.uint8)
    fg_n, fg_labels, fg_stats, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
    if fg_n > 2:
        max_area = int(fg_stats[1:, cv2.CC_STAT_AREA].max())
        min_keep = max(48, int(max_area * 0.003))
        for lbl in range(1, fg_n):
            if fg_stats[lbl, cv2.CC_STAT_AREA] < min_keep:
                alpha[fg_labels == lbl] = 0.0

    rgba_out = np.dstack([arr, np.clip(np.round(alpha), 0, 255).astype(np.uint8)])
    return Image.fromarray(rgba_out, mode="RGBA")


def normalize_sprite_to_fixed_canvas(
    raw_img_path: Path,
    out_webp_path: Path,
    is_jump: bool,
    target_fg_h: int,
    sprite_id: str,
) -> tuple[int, int, int]:
    with Image.open(raw_img_path) as im:
        pil_rgba = cutout_rgba_pil(im)

    bbox = pil_rgba.getbbox()
    if bbox is None:
        raise RuntimeError(f"Ảnh {raw_img_path.name} bị trống hoàn toàn sau khi tách nền!")

    cropped = pil_rgba.crop(bbox)
    cw, ch = cropped.size
    scale = target_fg_h / max(1, ch)
    sw = max(1, round(cw * scale))
    sh = max(1, round(ch * scale))

    if sw > MAX_SPRITE_W:
        clamp_scale = MAX_SPRITE_W / sw
        sw = MAX_SPRITE_W
        sh = max(1, round(sh * clamp_scale))
        print(
            f"  [WARN] {sprite_id}: bề ngang sprite chạm giới hạn {MAX_SPRITE_W}px (height thu thành {sh}px)",
            file=sys.stderr,
        )

    resized = cropped.resize((sw, sh), Image.Resampling.LANCZOS)
    alpha_arr = np.array(resized.getchannel("A"))
    lower_y = int(sh * 0.75)
    lower_slice = alpha_arr[lower_y:, :] > 20
    _, xs_low = np.where(lower_slice)
    feet_center_x = 0.5 * (float(xs_low.min()) + float(xs_low.max())) if len(xs_low) > 0 else sw * 0.5

    paste_x = int(round((CANVAS_W * 0.5) - feet_center_x))
    paste_x = max(8, min(CANVAS_W - 8 - sw, paste_x))
    paste_y = (
        max(4, min(GROUND_ANCHOR_Y - sh, 6))
        if is_jump
        else max(4, GROUND_ANCHOR_Y - sh)
    )

    canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    canvas.paste(resized, (paste_x, paste_y), resized)

    out_webp_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_webp_path, format="WEBP", quality=82, method=6)
    return CANVAS_W, CANVAS_H, out_webp_path.stat().st_size


def convert_bg_to_webp(
    raw_png_path: Path,
    out_webp_path: Path,
    target_w: int = 1440,
    target_h: int = 810,
) -> tuple[int, int, int]:
    with Image.open(raw_png_path) as im:
        rgb = im.convert("RGB")
        fitted = ImageOps.fit(
            rgb,
            (target_w, target_h),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, 0.72),
        )
    out_webp_path.parent.mkdir(parents=True, exist_ok=True)
    fitted.save(out_webp_path, format="WEBP", quality=78, method=6)
    return target_w, target_h, out_webp_path.stat().st_size


def prepare_refs() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    hub_src = BG_DIR / "stage1-hub.webp"
    if not hub_src.is_file():
        raise FileNotFoundError(f"Thiếu ảnh nền Stage 1: {hub_src}")
    with Image.open(hub_src) as im:
        im.convert("RGB").save(CACHE_DIR / "stage-style-ref.png", format="PNG")

    for char_name in ("female-kdc", "male-kdc"):
        src_webp = CHAR_DIR / f"{char_name}.webp"
        if not src_webp.is_file():
            raise FileNotFoundError(f"Thiếu sprite tham chiếu: {src_webp}")
        with Image.open(src_webp) as im:
            save_rgba_on_white_square(im, CACHE_DIR / f"ref-{char_name}.png", size=512)


def build_asset_specs() -> list[dict[str, Any]]:
    return [
        {
            "id": "stage2-journey",
            "kind": "bg",
            "out": BG_DIR / "stage2-journey.webp",
            "aspect": "16:9",
            "ref_png": CACHE_DIR / "stage-style-ref.png",
            "prompt": STAGE2_BG_PROMPT,
        },
        {
            "id": "female-kdc-star",
            "kind": "sprite",
            "is_jump": True,
            "target_fg_h": 338,
            "out": CHAR_DIR / "female-kdc-star.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "prompt": (
                "Keep the EXACT SAME mature 28-year-old Vietnamese female educator from the reference image "
                "(identical adult face, warm radiant smile, neat shoulder-length dark brown-black hair tucked behind her ear — NO ponytail, NO hair clip, NO skirt — "
                "bright #F4702F orange KDC polo shirt with crisp white collar, small white-and-orange lanyard ID badge, dark navy tailored trousers, white-and-orange sneakers, bold #1E293B ink lines) facing RIGHT in three-quarter view. "
                "ADD a neat dark navy-and-#F4702F-orange educator BACKPACK worn snugly on her back (with padded shoulder straps visible on her shoulders). "
                "Change her pose to a JOYFUL STAR-CATCHING MID-AIR HOP facing RIGHT: looking upward excitedly toward the upper sky, "
                "reaching ONE arm high above her head with an OPEN HAND joyfully plucking/catching an invisible star from above, "
                "other arm bent for balance, and knees tucked gently in a playful light hop, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-kdc-star",
            "kind": "sprite",
            "is_jump": True,
            "target_fg_h": 338,
            "out": CHAR_DIR / "male-kdc-star.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male educator from the reference image "
                "(identical face, smart dark-rimmed glasses, short dark hair, joyful smile, bright #F4702F orange KDC polo shirt with crisp white collar, "
                "small white-and-orange lanyard ID badge, dark navy trousers, white-and-orange sneakers, bold #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Instead of a loose side bag, give him a neat dark navy-and-#F4702F-orange educator BACKPACK worn snugly on his back with clean shoulder straps. "
                "Change his pose to a JOYFUL STAR-CATCHING MID-AIR HOP facing RIGHT: looking upward happily toward the upper sky, "
                "reaching ONE arm high above his head with an OPEN HAND plucking/catching an invisible star from above, "
                "other arm bent for balance, and knees tucked gently in a light energetic hop, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-kdc-cheer",
            "kind": "sprite",
            "is_jump": False,
            "target_fg_h": 336,
            "out": CHAR_DIR / "female-kdc-cheer.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "prompt": (
                "Keep the EXACT SAME mature 28-year-old Vietnamese female educator from the reference image "
                "(identical adult face, neat shoulder-length dark hair tucked behind ear — NO ponytail, NO hair clip, NO skirt — "
                "bright #F4702F orange KDC polo shirt with crisp white collar, lanyard ID badge, dark navy trousers, white-and-orange sneakers, bold #1E293B ink lines) facing RIGHT in three-quarter view. "
                "ADD a neat dark navy-and-#F4702F-orange educator BACKPACK worn snugly on her back with clean shoulder straps. "
                "Change her pose to a RADIANT VICTORY CHEER STANDING POSE: standing squarely with BOTH sneakers planted happily on the ground in slight celebratory bounce, "
                "BOTH arms raised joyfully upward in a wide celebratory V-shape cheer with bright jubilant open-mouth smile as she shouts in triumph upon arriving at the right school, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-kdc-cheer",
            "kind": "sprite",
            "is_jump": False,
            "target_fg_h": 336,
            "out": CHAR_DIR / "male-kdc-cheer.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male educator from the reference image "
                "(identical face, glasses, short dark hair, bright #F4702F orange KDC polo shirt with crisp white collar, lanyard ID badge, dark navy trousers, white-and-orange sneakers, bold #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Give him a neat dark navy-and-#F4702F-orange educator BACKPACK worn snugly on his back with clean shoulder straps. "
                "Change his pose to a RADIANT VICTORY CHEER STANDING POSE: standing squarely with BOTH sneakers planted happily on the ground, "
                "BOTH arms raised joyfully upward in a wide celebratory V-shape cheer with a big jubilant beaming smile upon finally arriving at the right school, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
    ]


def print_stats() -> int:
    total = 0
    print("\n=== THỐNG KÊ PUBLIC/WORKART ===")
    for sub in ("char", "props", "bg"):
        sub_dir = WORKART_DIR / sub
        files = sorted(sub_dir.glob("*.webp")) if sub_dir.is_dir() else []
        sub_bytes = sum(f.stat().st_size for f in files)
        total += sub_bytes
        print(f"- {sub}/: {len(files)} files | {sub_bytes / 1024:.2f} KB ({sub_bytes} B)")
    mb = total / (1024 * 1024)
    print(f"- TỔNG public/workart/: {total / 1024:.2f} KB ({mb:.3f} MB, {total} B)")
    if total > TOTAL_LIMIT_BYTES:
        print(
            f"[WARN] Tổng {mb:.3f} MB vượt ngưỡng {TOTAL_LIMIT_BYTES / (1024 * 1024):.2f} MB!",
            file=sys.stderr,
        )
        return 1
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Sinh background Stage 2 (Tối -> Mưa -> Sáng) và sprite hái sao / reo mừng cho Trang 3."
    )
    parser.add_argument(
        "--only",
        type=str,
        default="",
        help="Danh sách id cách nhau bởi dấu phẩy (vd: stage2-journey,female-kdc-star).",
    )
    parser.add_argument(
        "--keep-cache",
        action="store_true",
        help="Giữ lại .cache_workart/ để kiểm tra.",
    )
    args = parser.parse_args()

    api_key = load_gemini_api_key()
    if not api_key:
        print("[ERROR] Thiếu GEMINI_API_KEY trong biến môi trường hoặc .env!", file=sys.stderr)
        return 2

    prepare_refs()
    specs = build_asset_specs()

    if args.only.strip():
        wanted = {item.strip() for item in args.only.split(",") if item.strip()}
        known = {s["id"] for s in specs}
        unknown = wanted - known
        if unknown:
            print(f"[ERROR] ID không hợp lệ: {', '.join(sorted(unknown))}", file=sys.stderr)
            return 2
        selected = [s for s in specs if s["id"] in wanted]
    else:
        selected = specs

    total_n = len(selected)
    for idx, item in enumerate(selected, start=1):
        sid = item["id"]
        kind = item["kind"]
        ref_png: Path | None = item.get("ref_png")
        print(
            f"[{idx}/{total_n}] Đang sinh '{sid}' (aspect={item['aspect']}, ref={ref_png.name if ref_png else None})...",
            flush=True,
        )
        img_bytes = call_gemini_image(api_key, item["prompt"], item["aspect"], ref_png)
        raw_png = CACHE_DIR / f"{sid}.png"
        raw_png.parent.mkdir(parents=True, exist_ok=True)
        raw_png.write_bytes(img_bytes)

        if kind == "bg":
            w, h, sz = convert_bg_to_webp(raw_png, item["out"], 1440, 810)
        else:
            w, h, sz = normalize_sprite_to_fixed_canvas(
                raw_png,
                item["out"],
                bool(item["is_jump"]),
                int(item["target_fg_h"]),
                sid,
            )

        print(
            f"  -> OK {item['out'].relative_to(WORKSPACE_ROOT)} | {w}x{h} | {sz / 1024:.2f} KB ({sz} B)",
            flush=True,
        )
        if idx < total_n:
            time.sleep(0.9)

    rc = print_stats()
    if not args.keep_cache and CACHE_DIR.exists():
        shutil.rmtree(CACHE_DIR)
        print("Đã xóa sạch thư mục tạm .cache_workart/.")
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
