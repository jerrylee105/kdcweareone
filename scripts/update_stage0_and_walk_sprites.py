#!/usr/bin/env python3
"""Nâng cấp Stage 0 HCM hiện đại + Redesign Cô giáo KDC + Chu kỳ đi bộ 3 frame (idle/-w1/-w2).

Chạy trong /Users/alejandro/CODE/BTS, sử dụng GEMINI_API_KEY qua Gemini Image API
(gemini-2.5-flash-image, fallback gemini-3.1-flash-image).
Mọi file tạm nằm gọn trong .cache_workart/ và cần xóa sau khi kiểm tra trực quan.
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
PROPS_DIR = WORKART_DIR / "props"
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
    "NO background scenery, NO floor shadow blob, NO ground line, NO watermark, NO text, NO letters"
)

CHAR_LINE_STYLE = (
    "2D flat-shaded cartoon game character sprite in the playful vector-illustrated style of "
    "Robby Leonardi and Duolingo World, clean cel shading, crisp shapes, "
    "bold dark #1E293B outlines, full body head-to-toe clearly visible, facing RIGHT in three-quarter side view"
)

STAGE0_PROMPT = (
    "Use the attached reference image STRICTLY for its lush, warm, hand-painted 2D platformer game-art brush style, "
    "atmospheric sunlit depth, soft painterly shading, volumetric peach-cream cumulus clouds, and textured earth cross-section "
    "(STRICTLY DO NOT copy the vertical pipes, cyan pixel trees, mountain silhouettes, or glowing blue circuit lines from the reference — "
    "paint a brand-new, romantic, vibrant sunlit Ho Chi Minh City panoramic game scene). "
    "Full-bleed 16:9 side-scrolling 2D game background artwork with ZERO black letterbox bars, ZERO borders, NO people, NO characters, NO vehicles on the sidewalk, "
    "avoiding stiff flat corporate clip-art — paint organic curved brushwork, atmospheric perspective mist, and warm golden Saigon morning light: "
    "(1) LEFT UNIVERSITY ZONE (x = 3% to 28%): painted three-quarter architectural entrance archway gate on the left sidewalk with a clean cream-and-navy signboard reading ONLY 'ĐẠI HỌC' in bold crisp letters "
    "(STRICTLY ONLY 'ĐẠI HỌC' — NO 'SƯ PHẠM', NO 'TP.HCM', NO extra subtitle). Directly BEHIND and rising warmly above the gate sit charming multi-story Vietnamese university lecture hall buildings ('giảng đường đại học') "
    "with warm ochre-cream facades, arched corridors, terracotta-accent roofs, glowing classroom windows, lush painterly trees, and splashes of red phoenix flowers; "
    "(2) CENTER UNMISTAKABLE HO CHI MINH CITY SKYLINE & SAIGON RIVER (x = 28% to 72%): romantic sunlit urban riverfront panorama showcasing the shimmering Saigon River curving along the midground, "
    "spanned by the iconic white leaning single-pylon Cầu Ba Son (Thủ Thiêm 2) cable-stayed bridge, and fronted/backed by unmistakable Saigon landmarks bathed in golden haze: "
    "Bitexco Financial Tower with its unmistakable curved lotus-bud glass profile AND circular cantilevered helipad disc jutting horizontally out from the side, "
    "towering Landmark 81 with its signature bundled stepped glass-tube spire, plus layered Saigon waterfront towers and palm trees; "
    "(3) HIGH ELEVATED METRO TRAIN (upper-midground, around y = 50% to 58% from top): a sleek modern white-and-blue HCMC Metro Line 1 train gliding left-to-right across a tall, graceful elevated concrete viaduct bridge on slender piers, "
    "positioned CLEARLY HIGH ABOVE the treetops and riverside bridge (NOT low near the bushes); "
    "(4) RIGHT 'KDC EDUCATION' CENTER FACING LEFT (x = 72% to 97%): warm, inviting modern 3-story glass-and-terracotta-orange (#F4702F) Education Center building painted in dynamic three-quarter architectural perspective TURNED AND FACING TOWARD THE LEFT "
    "so its main glass lobby doors, welcoming cantilevered orange entrance canopy, glowing warm windows, and bold prominent rooftop/facade sign clearly spelling 'KDC EDUCATION' in crisp white capitals angle ~35 degrees LEFT to welcome anyone arriving from the left gate, "
    "while the narrower receding side facade tapers toward the right edge; "
    "(5) ARTISTIC BOTTOM 13% GROUND RAIL: painterly cobblestone/sidewalk walkway strip topped with lush hand-painted grass tufts and warm layered terracotta earth & stones cross-section running continuously flat and level from edge to edge with NO pits or trenches."
)

STAGE1_HUB_PROMPT = (
    "Use the attached reference image STRICTLY to match its warm sunlit 2D hand-painted game-art brush style, golden Saigon morning daylight, terracotta-orange & cream architectural colors of the 'KDC EDUCATION' building on the right edge, and the exact height & style of its bottom flat paved walkway + dark terracotta stone masonry foundation strip "
    "(STRICTLY DO NOT draw any university gate, Saigon river, cable-stayed bridge, Bitexco tower, Landmark 81 skyscraper, tall city skyline, metro train, vertical green/blue/orange pipes, or glowing circuit boards). "
    "Draw a brand-new full-bleed 16:9 side-scrolling 2D platformer game cutaway interior background of a modern, warm, inspiring KDC TEACHER TRAINING HUB ('Phòng Tập Huấn Giáo Viên KDC Education') with ZERO black letterbox bars, ZERO borders, NO people, NO characters, NO floating steps/platforms/blocks in the lower half, NO readable small text: "
    "(1) SEAMLESS LEFT ENTRY TRANSITION (x = 0% to 16%): directly continuing from the terracotta-orange and warm cream wall, glass entrance lobby, and warm sunlit doorway of the 'KDC EDUCATION' building from the reference's right edge, smoothly opening cross-section style from the entrance lobby into the spacious KDC Training Room; "
    "(2) SUNLIT TRAINING HUB INTERIOR (x = 16% to 84%): clean, airy 2D game interior featuring light oak wood & cream acoustic wall panels accented with warm #F4702F terracotta trim, large sunlit panoramic windows across the upper back wall showing soft sunlit green foliage outside, a sleek wide wall-mounted interactive smartboard/presentation screen with soft abstract glowing geometric UI shapes (NO text), tidy recessed wall shelves holding digital tablets and EdTech kits, warm hanging pendant lights, and lush indoor potted plants. Keep the lower 45% of the interior floor spacious and completely clear of foreground furniture so interactive competency platforms can sit cleanly on top; "
    "(3) BRIGHT EXIT DOORWAY ON RIGHT EDGE (x = 84% to 100%): bright floor-to-ceiling arched glass doorway and terrace opening at the right end onto sunlit green grass and warm morning light to transition cleanly outdoors toward the next stage; "
    "(4) CONTINUOUS LEVEL FLOOR & FOUNDATION RAIL (strictly bottom 9% height from x = 0% to 100%): a flat, completely horizontal light warm cream-stone interior floor walkway strip (~6.0% to 9.2% up from bottom) resting atop the exact same warm dark terracotta-brown cobblestone/earth foundation base (~0% to 6.0% up from bottom) matching the attached reference image edge-to-edge so Stage 1 and Stage 2 connect seamlessly."
)

FEMALE_BASE_DESIGN = (
    "mature 28-year-old Vietnamese female educator (same adult head-to-body proportions, height, eye style, and #1E293B ink line weight as the male teacher reference — NOT a teenager or schoolgirl), "
    "warm confident friendly smile, neat shoulder-length dark brown-black hair parted cleanly and tucked neatly behind one ear (STRICTLY NO ponytail, NO high bun, NO hair clips), "
    "wearing a bright #F4702F orange KDC polo shirt with crisp white collar and small blank white-and-orange ID badge on a short orange neck lanyard, "
    "wearing smart tailored full-length dark navy-slate straight trousers/slacks matching the male teacher's trousers (STRICTLY NO skirt, NO pleated skirt), "
    "clean white-and-orange athletic sneakers, "
    "STRICTLY NO shoulder bag, NO cross-body satchel, NO purse, NO handbag, NO strap across her chest"
)

MALE_BASE_TRAITS = (
    "young adult Vietnamese male educator with neat short dark hair, smart dark-rimmed glasses, warm confident smile, "
    "wearing a bright #F4702F orange polo shirt with crisp white collar, small blank white-and-orange ID badge on an orange lanyard, "
    "dark navy cross-body laptop satchel, dark navy trousers, and white-and-orange sneakers"
)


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
    """Composite một sprite RGBA lên nền trắng tinh khiết 512x512 để làm ref ổn định cho Gemini."""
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

    # Nếu ảnh đã là RGBA trong suốt thật sự ở viền thì giữ alpha gốc làm nền ban đầu
    already_transparent = int((in_alpha < 20).sum()) > (arr.shape[0] * arr.shape[1] * 0.1)

    if already_transparent:
        alpha = in_alpha.astype(np.float32)
    else:
        h, w, _ = arr.shape
        min_c = arr.min(axis=2)
        max_c = arr.max(axis=2)
        is_white_neutral = ((min_c >= 232) & ((max_c - min_c) <= 26)).astype(np.uint8)

        num_labels, labels = cv2.connectedComponents(is_white_neutral, connectivity=4)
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

        # Anti-halo 1-2px ring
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

    # Loại bỏ hạt nhiễu rời rạc cực nhỏ ở ngoài biên (< 0.2% diện tích nhân vật)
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
    variant: str,
    sprite_id: str,
) -> tuple[int, int, int]:
    """Chuẩn hóa mọi sprite nhân vật về đúng khung 320x360, đế giày y=352, tâm 25% dưới ở x=160."""
    with Image.open(raw_img_path) as im:
        pil_rgba = cutout_rgba_pil(im)

    bbox = pil_rgba.getbbox()
    if bbox is None:
        raise RuntimeError(f"Ảnh {raw_img_path.name} bị trống hoàn toàn sau khi tách nền!")

    cropped = pil_rgba.crop(bbox)
    cw, ch = cropped.size

    is_jump = sprite_id.endswith("-jump")
    target_fg_h = 340 if is_jump else (342 if variant == "grad" else 332)
    scale = target_fg_h / max(1, ch)
    sw = max(1, round(cw * scale))
    sh = max(1, round(ch * scale))

    if sw > MAX_SPRITE_W:
        clamp_scale = MAX_SPRITE_W / sw
        sw = MAX_SPRITE_W
        sh = max(1, round(sh * clamp_scale))
        print(
            f"  [WARN] {sprite_id}: bề ngang sprite ({sw}px) chạm giới hạn {MAX_SPRITE_W}px (height thu thành {sh}px)",
            file=sys.stderr,
        )

    resized = cropped.resize((sw, sh), Image.Resampling.LANCZOS)
    alpha_arr = np.array(resized.getchannel("A"))

    # Định tâm X theo midpoint của 25% phần dưới (chân/giày) để áo choàng elite hoặc bước chân không giật ngang
    lower_y = int(sh * 0.75)
    lower_slice = alpha_arr[lower_y:, :] > 20
    _, xs_low = np.where(lower_slice)
    if len(xs_low) > 0:
        feet_center_x = 0.5 * (float(xs_low.min()) + float(xs_low.max()))
    else:
        feet_center_x = sw * 0.5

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


def convert_bg_to_webp(raw_png_path: Path, out_webp_path: Path, target_w: int = 1440, target_h: int = 810) -> tuple[int, int, int]:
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


def prepare_existing_male_refs() -> None:
    """Bảo lưu ảnh gốc male-{kdc,rain,elite} trước khi male-{kdc,rain,elite}.webp bị ghi đè thành idle."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    for variant in ("kdc", "rain", "elite"):
        ref_png = CACHE_DIR / f"ref-male-{variant}.png"
        orig_png = CACHE_DIR / f"orig-male-{variant}.png"
        src_webp = CHAR_DIR / f"male-{variant}.webp"
        w1_webp = CHAR_DIR / f"male-{variant}-w1.webp"

        # Nếu orig_png chưa tồn tại, ưu tiên lấy từ w1 (nếu đã chạy trước đó) hoặc từ male-{variant}.webp hiện tại
        if not orig_png.is_file():
            source_file = w1_webp if w1_webp.is_file() else src_webp
            if not source_file.is_file():
                raise FileNotFoundError(f"Không tìm thấy {source_file} để trích xuất reference!")
            with Image.open(source_file) as im:
                im.convert("RGBA").save(orig_png, format="PNG")

        if not ref_png.is_file():
            with Image.open(orig_png) as im:
                save_rgba_on_white_square(im, ref_png, size=512)


def prepare_existing_char_refs() -> None:
    """Chuẩn bị ref PNG 512x512 trên nền trắng cho male/female grad & kdc từ file webp hiện có."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    for name in ("male-grad", "male-kdc", "female-grad", "female-kdc"):
        src_webp = CHAR_DIR / f"{name}.webp"
        ref_png = CACHE_DIR / f"ref-{name}.png"
        if not ref_png.is_file() and src_webp.is_file():
            with Image.open(src_webp) as im:
                save_rgba_on_white_square(im, ref_png, size=512)


def prepare_stage1_style_ref() -> Path | None:
    """Chuyển stage1-hub.webp thành PNG tạm trong .cache_workart/ nếu cần cho stage0."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    style_ref_src = BG_DIR / "stage1-hub.webp"
    if not style_ref_src.is_file():
        return None
    out_png = CACHE_DIR / "stage1-style-ref.png"
    with Image.open(style_ref_src) as im:
        im.convert("RGB").save(out_png, format="PNG")
    return out_png


def prepare_stage0_style_ref() -> Path:
    """Chuyển stage0-campus.webp thành PNG tạm để đồng bộ màu, bút pháp và mặt sàn cho stage1-hub."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    src = BG_DIR / "stage0-campus.webp"
    if not src.is_file():
        raise FileNotFoundError(f"Thiếu ảnh nền Stage 0: {src}")
    out_png = CACHE_DIR / "stage0-style-ref.png"
    with Image.open(src) as im:
        im.convert("RGB").save(out_png, format="PNG")
    return out_png


def build_asset_specs() -> list[dict[str, Any]]:
    specs: list[dict[str, Any]] = [
        {
            "id": "stage0-campus",
            "kind": "bg",
            "out": BG_DIR / "stage0-campus.webp",
            "aspect": "16:9",
            "ref_png": CACHE_DIR / "stage1-style-ref.png",
            "prompt": STAGE0_PROMPT,
        },
        # --- Re-normalize 3 existing male walking poses directly into -w1 (no API call) ---
        {
            "id": "male-kdc-w1",
            "kind": "renorm",
            "variant": "kdc",
            "raw_src": CACHE_DIR / "orig-male-kdc.png",
            "out": CHAR_DIR / "male-kdc-w1.webp",
        },
        {
            "id": "male-rain-w1",
            "kind": "renorm",
            "variant": "rain",
            "raw_src": CACHE_DIR / "orig-male-rain.png",
            "out": CHAR_DIR / "male-rain-w1.webp",
        },
        {
            "id": "male-elite-w1",
            "kind": "renorm",
            "variant": "elite",
            "raw_src": CACHE_DIR / "orig-male-elite.png",
            "out": CHAR_DIR / "male-elite-w1.webp",
        },
        # --- Female KDC Base (Idle) generated FIRST using male-kdc ref for identical proportions ---
        {
            "id": "female-kdc",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "female-kdc.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "save_ref_png": CACHE_DIR / "ref-female-kdc.png",
            "prompt": (
                f"{CHAR_LINE_STYLE}. Design a NEW {FEMALE_BASE_DESIGN}. "
                "STANDING IDLE POSE AT REST: standing upright comfortably facing RIGHT in three-quarter view with BOTH feet planted neatly together on the ground (not mid-stride, arms relaxed smoothly at sides with a welcoming friendly gesture), "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Male Idle & W2 (KDC, Rain, Elite) ---
        {
            "id": "male-kdc",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "male-kdc.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male teacher from the reference image "
                "(identical face, glasses, hair, #F4702F orange polo, white collar, lanyard ID badge, dark navy satchel, navy trousers, orange sneakers, #1E293B ink weight). "
                "Change ONLY his pose to a STANDING IDLE POSE AT REST facing RIGHT in three-quarter view: standing upright naturally with BOTH feet planted side-by-side together on the ground (not mid-stride) and relaxed arms gently at his sides, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-kdc-w2",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "male-kdc-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male teacher from the reference image "
                "(identical face, glasses, hair, #F4702F orange polo, white collar, lanyard ID badge, dark navy satchel, navy trousers, orange sneakers, #1E293B ink weight) facing RIGHT. "
                "Change ONLY his walking pose to the COMPLETELY OPPOSITE ARM AND LEG PHASE: "
                "his LEFT (far) arm swings BEHIND his back (COMPLETELY TUCKED BEHIND TORSO — NO left fist or hand sticking out in front of chest!), "
                "his RIGHT (near) arm bends and swings clearly FORWARD to the right across the front of his torso, "
                "his RIGHT (near) leg swings boldly FORWARD to the right overlapping in front, and his LEFT (far) leg pushes straight BACK to the left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-rain",
            "kind": "sprite",
            "variant": "rain",
            "out": CHAR_DIR / "male-rain.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-rain.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male teacher wearing the semi-transparent #F9AA71 amber-orange hooded raincoat over his orange polo, lanyard badge, satchel, navy trousers, and orange sneakers from the reference image. "
                "Change ONLY his pose to a STANDING IDLE POSE AT REST facing RIGHT in three-quarter view: standing upright naturally with BOTH feet planted neatly together on the ground (not mid-stride) and relaxed arms at his sides, "
                "NO floating rain lines outside his body, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-rain-w2",
            "kind": "sprite",
            "variant": "rain",
            "out": CHAR_DIR / "male-rain-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-rain.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male teacher in the semi-transparent #F9AA71 amber-orange hooded raincoat from the reference image facing RIGHT (NO floating blue lines outside hood). "
                "Change ONLY his walking pose to the COMPLETELY OPPOSITE ARM AND LEG PHASE: "
                "his LEFT (far) arm swings BEHIND his back (NO raised left fist sticking out in front of chest!), "
                "his RIGHT (near) arm bends clearly FORWARD to the right in front of his raincoat torso, "
                "his RIGHT (near) leg swings boldly FORWARD to the right in front, and his LEFT (far) leg pushes BACK to the left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-elite",
            "kind": "sprite",
            "variant": "elite",
            "out": CHAR_DIR / "male-elite.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-elite.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male teacher with the golden-amber hero cape, golden star chest badge, orange polo, lanyard badge, navy trousers, and orange sneakers from the reference image (keep cape compact behind his back, not overly wide). "
                "Change ONLY his pose to a heroic STANDING IDLE POSE AT REST facing RIGHT in three-quarter view: standing upright tall with BOTH feet planted neatly together on the ground (not mid-stride), cape draping cleanly behind shoulders, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-elite-w2",
            "kind": "sprite",
            "variant": "elite",
            "out": CHAR_DIR / "male-elite-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-elite.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male teacher with the compact golden-amber hero cape, golden star badge, orange polo, lanyard badge, navy trousers, and orange sneakers from the reference image facing RIGHT. "
                "Change ONLY his walking pose to the COMPLETELY OPPOSITE ARM AND LEG PHASE: "
                "his LEFT (far) arm swings BEHIND his back under the cape (NO left fist raised in front of chest!), "
                "his RIGHT (near) arm bends clearly FORWARD to the right in front of his waist, "
                "his RIGHT (near) leg swings boldly FORWARD to the right overlapping in front, and his LEFT (far) leg pushes straight BACK to the left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Male Grad (Idle first, then w1 & w2 from ref-male-grad) ---
        {
            "id": "male-grad",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "male-grad.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "save_ref_png": CACHE_DIR / "ref-male-grad.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male character from the reference image (identical face, glasses, hair, proportions, #1E293B ink weight) facing RIGHT in three-quarter view. "
                "Change his outfit to a classic dark navy graduation gown, mortarboard graduation cap with #F4702F orange tassel, #F4702F orange graduation stole draped cleanly around his neck, dark navy trousers & dark shoes, "
                "holding ONLY ONE rolled white paper diploma tied with a small orange ribbon in one hand (the other hand relaxed at his side — NEVER two diplomas). "
                "STANDING IDLE POSE AT REST: standing upright with BOTH feet planted neatly together on the ground (not mid-stride), "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-grad-w1",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "male-grad-w1.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-grad.png",
            "prompt": (
                "Keep the EXACT SAME male graduate character, dark navy gown, mortarboard cap with orange tassel, orange stole, and SINGLE rolled white diploma from the reference image facing RIGHT. "
                "Change ONLY his pose to WALKING STRIDE 1 facing RIGHT: his empty LEFT (far) hand swings clearly FORWARD-right while his RIGHT (near) arm holding the single rolled diploma swings BACK behind his hip, "
                "with a wide stride where his LEFT (far) leg steps forward-right and his RIGHT (near) leg trails back-left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-grad-w2",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "male-grad-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-grad.png",
            "prompt": (
                "Keep the EXACT SAME male graduate character, dark navy gown, mortarboard cap with orange tassel, orange stole, and SINGLE rolled white diploma from the reference image facing RIGHT. "
                "Change ONLY his pose to OPPOSITE WALKING STRIDE 2 facing RIGHT: his empty LEFT (far) arm swings BEHIND his back (NO empty hand in front!), "
                "his RIGHT (near) arm holding the single rolled diploma swings FORWARD-right across the front of his gown, "
                "with his RIGHT (near) leg stepping boldly forward-right pushing the gown hem open and his LEFT (far) leg trailing back-left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Female KDC Walk Frames (w1 & w2 from ref-female-kdc) ---
        {
            "id": "female-kdc-w1",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "female-kdc-w1.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "prompt": (
                "Keep the EXACT SAME mature Vietnamese female educator from the reference image "
                "(identical face, mature shoulder-length dark hair tucked behind ear, NO ponytail, NO bag, #F4702F orange polo, white collar, lanyard badge, tailored dark navy trousers/slacks, white-and-orange sneakers, #1E293B ink lines) facing RIGHT. "
                "Change ONLY her pose to WALKING STRIDE 1 facing RIGHT: LEFT (far) leg stepping clearly FORWARD to the right, RIGHT (near) leg pushing clearly BEHIND to the left, LEFT arm swung forward, RIGHT arm swung back, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-kdc-w2",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "female-kdc-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "prompt": (
                "Keep the EXACT SAME mature Vietnamese female educator from the reference image "
                "(identical smooth 28yo face, mature shoulder-length dark hair tucked behind ear, NO ponytail, NO bag, #F4702F orange polo, white collar, lanyard badge, tailored dark navy trousers/slacks, white-and-orange sneakers, #1E293B ink lines) facing RIGHT. "
                "Change ONLY her pose to OPPOSITE WALKING STRIDE 2 facing RIGHT: "
                "her LEFT (far) arm swings BEHIND her back (HIDDEN behind torso — DO NOT draw any raised hand in front of chest!), "
                "her RIGHT (near) arm bends clearly FORWARD to the right in front of her waist/chest, "
                "her LEFT (far) leg steps boldly FORWARD to the right while her RIGHT (near) leg pushes straight BACK to the left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Female Grad (Idle first, then w1 & w2 from ref-female-grad) ---
        {
            "id": "female-grad",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "female-grad.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "save_ref_png": CACHE_DIR / "ref-female-grad.png",
            "prompt": (
                "Keep the EXACT SAME mature Vietnamese female educator from the reference image "
                "(identical mature face, shoulder-length dark hair tucked neatly behind ear — NO ponytail, NO hair clip, NO bag, white-and-orange sneakers, dark navy trouser hems visible) facing RIGHT in three-quarter view. "
                "Put a classic dark navy graduation gown over her outfit, mortarboard graduation cap with #F4702F orange tassel, #F4702F orange graduation stole around her neck, "
                "holding ONLY ONE rolled white paper diploma tied with an orange ribbon in one hand. "
                "STANDING IDLE POSE AT REST: standing upright with BOTH feet planted neatly together on the ground (not mid-stride), "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-grad-w1",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "female-grad-w1.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-grad.png",
            "prompt": (
                "Keep the EXACT SAME mature female graduate character, shoulder-length dark hair, dark navy gown, mortarboard cap with orange tassel, orange stole, white-and-orange sneakers, NO bag, and SINGLE rolled diploma from the reference image facing RIGHT. "
                "Change ONLY her pose to WALKING STRIDE 1 facing RIGHT: LEFT (far) leg stepping clearly FORWARD to the right, RIGHT (near) leg trailing clearly BEHIND to the left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-grad-w2",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "female-grad-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-grad.png",
            "prompt": (
                "Keep the EXACT SAME mature female graduate character, shoulder-length dark hair, dark navy gown, mortarboard cap with orange tassel, orange stole, white-and-orange sneakers, NO bag, and SINGLE rolled diploma from the reference image facing RIGHT. "
                "Change ONLY her pose to OPPOSITE WALKING STRIDE 2 facing RIGHT: "
                "her empty LEFT (far) arm swings BEHIND her back (NO empty hand visible in front!), "
                "her RIGHT (near) arm holding the single rolled diploma swings boldly FORWARD to the right in front of her gown, "
                "with her RIGHT (near) leg stepping boldly forward-right pushing the gown hem forward and her LEFT (far) leg trailing back-left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Female Rain (Idle first, then w1 & w2 from ref-female-rain) ---
        {
            "id": "female-rain",
            "kind": "sprite",
            "variant": "rain",
            "out": CHAR_DIR / "female-rain.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "save_ref_png": CACHE_DIR / "ref-female-rain.png",
            "prompt": (
                "Keep the EXACT SAME mature Vietnamese female educator from the reference image "
                "(identical mature face, shoulder-length dark hair visible under hood — NO ponytail, NO bag, NO strap, tailored dark navy trousers, white-and-orange sneakers, orange polo + lanyard badge visible subtly underneath) facing RIGHT in three-quarter view. "
                "Put a cute semi-transparent #F9AA71 amber-orange hooded raincoat with hood up neatly over her polo shirt and trousers (STRICTLY NO shoulder bag or satchel). "
                "STANDING IDLE POSE AT REST: standing upright with BOTH feet planted neatly together on the ground (not mid-stride), arms relaxed at sides, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-rain-w1",
            "kind": "sprite",
            "variant": "rain",
            "out": CHAR_DIR / "female-rain-w1.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-rain.png",
            "prompt": (
                "Keep the EXACT SAME mature female teacher in the semi-transparent #F9AA71 amber-orange hooded raincoat, dark navy trousers, white-and-orange sneakers, and NO bag from the reference image facing RIGHT. "
                "Change ONLY her pose to WALKING STRIDE 1 facing RIGHT: LEFT (far) leg stepping clearly FORWARD to the right, RIGHT (near) leg trailing BEHIND to the left, LEFT arm swung forward, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-rain-w2",
            "kind": "sprite",
            "variant": "rain",
            "out": CHAR_DIR / "female-rain-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-rain.png",
            "prompt": (
                "Keep the EXACT SAME mature female teacher in the semi-transparent #F9AA71 amber-orange hooded raincoat, dark navy trousers, white-and-orange sneakers, and NO bag from the reference image facing RIGHT. "
                "Change ONLY her pose to OPPOSITE WALKING STRIDE 2 facing RIGHT: "
                "her LEFT (far) arm swings BEHIND her back (HIDDEN behind coat — NO left hand raised in front of chest!), "
                "her RIGHT (near) arm bends clearly FORWARD to the right in front of her raincoat torso, "
                "her LEFT (far) leg steps boldly FORWARD to the right while her RIGHT (near) leg pushes straight BACK to the left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Female Elite (Idle first, then w1 & w2 from ref-female-elite) ---
        {
            "id": "female-elite",
            "kind": "sprite",
            "variant": "elite",
            "out": CHAR_DIR / "female-elite.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "save_ref_png": CACHE_DIR / "ref-female-elite.png",
            "prompt": (
                "Keep the EXACT SAME mature Vietnamese female educator from the reference image "
                "(identical mature face, neat shoulder-length dark hair tucked behind ear — NO ponytail, NO bag, #F4702F orange polo, white collar, lanyard ID badge, tailored dark navy trousers, white-and-orange sneakers) facing RIGHT in three-quarter view. "
                "Add a vibrant compact golden-amber hero cape draped neatly from her shoulders (keep cape narrow/compact curving close behind her back, NOT wide) plus a small golden star badge pinned on her orange polo chest (STRICTLY NO shoulder bag). "
                "STANDING IDLE POSE AT REST: standing upright tall with BOTH feet planted neatly together on the ground (not mid-stride), "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-elite-w1",
            "kind": "sprite",
            "variant": "elite",
            "out": CHAR_DIR / "female-elite-w1.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-elite.png",
            "prompt": (
                "Keep the EXACT SAME mature female teacher with the compact golden-amber hero cape, golden star badge, orange polo, lanyard badge, tailored dark navy trousers, white-and-orange sneakers, and NO bag from the reference image facing RIGHT. "
                "Change ONLY her pose to WALKING STRIDE 1 facing RIGHT: LEFT (far) leg stepping clearly FORWARD to the right, RIGHT (near) leg trailing BEHIND to the left, LEFT arm swung forward, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-elite-w2",
            "kind": "sprite",
            "variant": "elite",
            "out": CHAR_DIR / "female-elite-w2.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-elite.png",
            "prompt": (
                "Keep the EXACT SAME mature female teacher with smooth youthful face, compact golden-amber hero cape, golden star badge, orange polo, lanyard badge, tailored dark navy trousers, white-and-orange sneakers, and NO bag from the reference image facing RIGHT. "
                "Change ONLY her pose to OPPOSITE WALKING STRIDE 2 facing RIGHT: "
                "her LEFT (far) arm swings BEHIND her back under the cape (HIDDEN behind torso — NO left fist raised in front of chest!), "
                "her RIGHT (near) arm bends clearly FORWARD to the right in front of her torso, "
                "her LEFT (far) leg steps boldly FORWARD to the right while her RIGHT (near) leg pushes straight BACK to the left, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Stage 0 Jump & Mid-Air KDC Transform Sprites ---
        {
            "id": "male-grad-jump",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "male-grad-jump.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-grad.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male graduate character from the reference image "
                "(identical face, glasses, hair, dark navy graduation gown, mortarboard cap with #F4702F orange tassel, orange graduation stole, navy trouser hems, white-and-orange sneakers, and #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Change ONLY his pose to a dynamic MARIO PLATFORMER UPWARD JUMP POSE in mid-air: "
                "his RIGHT arm punches/reaches STRAIGHT UP high above his graduation mortarboard cap with an upward-reaching fist/hand ready to hit an overhead arcade button, "
                "his LEFT arm holds the SINGLE rolled white paper diploma tucked neatly near his hip, "
                "and BOTH knees/legs are energetically bent and tucked up dynamically in mid-air as he springs upward (head and joyful determined expression looking slightly up-right), "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "male-kdc-jump",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "male-kdc-jump.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male educator from the reference image "
                "(identical face, glasses, short dark hair, radiant joyful smile, #F4702F bright orange KDC polo shirt with crisp white collar, small blank white-and-orange ID badge on orange lanyard, dark navy cross-body laptop satchel, dark navy trousers, white-and-orange sneakers, and #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Change ONLY his pose to a HEROIC MID-AIR JUMP TRANSFORMATION POSE: "
                "leaping joyfully high in mid-air right after transforming into his KDC teacher uniform, "
                "with ONE arm raised high upward in victory above his head (just having tapped an overhead button), his other arm bent dynamically for balance, "
                "and BOTH knees bent energetically in a lively mid-air platformer leap (no diploma, pure vibrant KDC educator energy), "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-grad-jump",
            "kind": "sprite",
            "variant": "grad",
            "out": CHAR_DIR / "female-grad-jump.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-grad.png",
            "prompt": (
                "Keep the EXACT SAME mature 28-year-old Vietnamese female graduate character from the reference image "
                "(identical adult face, neat shoulder-length dark hair tucked cleanly behind her ear — NO ponytail, NO hair clip, NO bag — dark navy graduation gown, mortarboard cap with #F4702F orange tassel, orange graduation stole, dark navy trouser hems visible below gown, white-and-orange sneakers, and #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Change ONLY her pose to a dynamic MARIO PLATFORMER UPWARD JUMP POSE in mid-air: "
                "one arm stretches STRAIGHT UP high above her mortarboard cap with an upward fist/hand poised to press an overhead arcade button, "
                "her other hand holds the SINGLE rolled white paper diploma tucked neatly near her side, "
                "and BOTH knees/legs are energetically bent and tucked up in mid-air as she leaps upward (head slightly tilted up-right with a bright determined smile), "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-kdc-jump",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "female-kdc-jump.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "prompt": (
                "Keep the EXACT SAME mature 28-year-old Vietnamese female educator from the reference image "
                "(identical adult face, radiant joyful smile, neat shoulder-length dark hair tucked cleanly behind her ear — NO ponytail, NO hair clip, NO skirt, STRICTLY NO shoulder bag, NO cross-body satchel, NO purse, NO strap across her chest — bright #F4702F orange polo shirt with crisp white collar and small blank white-and-orange ID badge on orange neck lanyard, smart tailored full-length dark navy straight trousers, white-and-orange sneakers, and #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Change ONLY her pose to a HEROIC MID-AIR JUMP TRANSFORMATION POSE: "
                "leaping happily in mid-air right after transforming into her KDC teacher outfit, "
                "with ONE arm raised high upward in celebration above her head (just after tapping an overhead button), her other arm bent gracefully for balance, "
                "and BOTH knees bent energetically in an athletic mid-air platformer leap, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        # --- Stage 1 Training Hub Interior BG + KDC Certificate Sprites ---
        {
            "id": "stage1-hub",
            "kind": "bg",
            "out": BG_DIR / "stage1-hub.webp",
            "aspect": "16:9",
            "ref_png": CACHE_DIR / "stage0-style-ref.png",
            "prompt": STAGE1_HUB_PROMPT,
        },
        {
            "id": "male-kdc-cert",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "male-kdc-cert.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-male-kdc.png",
            "prompt": (
                "Keep the EXACT SAME young Vietnamese male educator from the reference image "
                "(identical face, glasses, short dark hair, radiant proud joyful smile, #F4702F bright orange KDC polo shirt with crisp white collar, small blank white-and-orange ID badge on orange lanyard, dark navy cross-body laptop satchel, dark navy trousers, white-and-orange sneakers, and #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Change ONLY his pose to STANDING PROUDLY HOLDING A TRAINING CERTIFICATE: "
                "standing tall and upright with BOTH feet planted neatly together on the ground (not mid-stride), "
                "raising a celebratory cream-and-gold framed KDC Training Certificate decorated ONLY with an orange seal ribbon, golden star emblem, and clean decorative horizontal bars (STRICTLY NO readable small letters/text) proudly upward with one hand in front of his chest/shoulder while giving an enthusiastic celebratory gesture, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
        {
            "id": "female-kdc-cert",
            "kind": "sprite",
            "variant": "kdc",
            "out": CHAR_DIR / "female-kdc-cert.webp",
            "aspect": "1:1",
            "ref_png": CACHE_DIR / "ref-female-kdc.png",
            "prompt": (
                "Keep the EXACT SAME mature 28-year-old Vietnamese female educator from the reference image "
                "(identical adult face, radiant proud smile, neat shoulder-length dark hair tucked cleanly behind her ear — NO ponytail, NO hair clip, NO skirt, STRICTLY NO shoulder bag, NO cross-body satchel, NO purse, NO strap across her chest — bright #F4702F orange polo shirt with crisp white collar and small blank white-and-orange ID badge on orange neck lanyard, smart tailored full-length dark navy straight trousers, white-and-orange sneakers, and #1E293B ink lines) facing RIGHT in three-quarter view. "
                "Change ONLY her pose to STANDING PROUDLY HOLDING A TRAINING CERTIFICATE: "
                "standing tall and upright with BOTH feet planted neatly together on the ground (not mid-stride), "
                "proudly holding a celebratory cream-and-gold framed KDC Training Certificate decorated ONLY with an orange seal ribbon, golden star emblem, and clean decorative horizontal bars (STRICTLY NO readable small letters/text) clearly raised in front of her shoulder/chest, "
                f"{SPRITE_ISOLATION_SUFFIX}"
            ),
        },
    ]
    return specs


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
        description="Cập nhật Stage 0 HCM hiện đại + Redesign Cô giáo KDC + Chu kỳ đi bộ 3 frame"
    )
    parser.add_argument(
        "--only",
        type=str,
        default="",
        help="Danh sách id cách nhau bởi dấu phẩy (vd: stage0-campus,female-kdc).",
    )
    parser.add_argument(
        "--keep-cache",
        action="store_true",
        help="Giữ lại .cache_workart/ để kiểm tra trực quan hoặc tái tạo lẻ.",
    )
    parser.add_argument(
        "--stats-only",
        action="store_true",
        help="Chỉ in thống kê kích thước hiện tại của public/workart/.",
    )
    args = parser.parse_args()

    if args.stats_only:
        return print_stats()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("[ERROR] Thiếu biến môi trường GEMINI_API_KEY!", file=sys.stderr)
        return 2

    prepare_stage1_style_ref()
    prepare_stage0_style_ref()
    prepare_existing_male_refs()
    prepare_existing_char_refs()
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

        if kind == "renorm":
            raw_src: Path = item["raw_src"]
            print(f"[{idx}/{total_n}] Chuẩn hóa lại '{sid}' từ {raw_src.name} -> 320x360...", flush=True)
            w, h, sz = normalize_sprite_to_fixed_canvas(raw_src, item["out"], item["variant"], sid)
            print(f"  -> OK {item['out'].relative_to(WORKSPACE_ROOT)} | {w}x{h} | {sz / 1024:.2f} KB ({sz} B)", flush=True)
            continue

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
            w, h, sz = normalize_sprite_to_fixed_canvas(raw_png, item["out"], item["variant"], sid)
            if item.get("save_ref_png"):
                with Image.open(item["out"]) as out_im:
                    save_rgba_on_white_square(out_im, item["save_ref_png"], size=512)

        print(f"  -> OK {item['out'].relative_to(WORKSPACE_ROOT)} | {w}x{h} | {sz / 1024:.2f} KB ({sz} B)", flush=True)

        if idx < total_n:
            time.sleep(0.9)

    rc = print_stats()
    if not args.keep_cache and CACHE_DIR.exists():
        shutil.rmtree(CACHE_DIR)
        print("Đã xóa sạch thư mục tạm .cache_workart/.")
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
