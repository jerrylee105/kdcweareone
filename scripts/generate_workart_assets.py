#!/usr/bin/env python3
"""Sinh bộ 20 tài nguyên WorkArt 2D Game (.webp) qua Gemini Image API cho Báo Tường Số KDC.

- Đọc GEMINI_API_KEY từ biến môi trường.
- Gọi gemini-2.5-flash-image (fallback gemini-3.1-flash-image) với responseModalities=["TEXT", "IMAGE"].
- Cắt nền trắng tinh khiết bằng BFS 4-connected từ 4 cạnh viền + khử quầng anti-halo 1-2px.
- Lưu file tạm ở .cache_workart/ (hỗ trợ --only id1,id2,... để tái tạo lẻ) và xuất WebP sang public/workart/.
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
HARD_LIMIT_BYTES = 2_000_000

SPRITE_ISOLATION_SUFFIX = (
    "isolated on pure solid flat #FFFFFF white background, bold clean dark ink outlines (#1E293B), "
    "generous white margin on all 4 sides so nothing touches image edges, "
    "NO background scenery, NO floor shadow blob, NO ground line, NO text, NO letters, NO watermark"
)

CHAR_STYLE_PREFIX = (
    "2D flat-shaded cartoon game character sprite in the playful vector-illustrated style of "
    "Robby Leonardi and Duolingo World, clean cel shading, crisp shapes, "
    "three-quarter side view facing RIGHT in a lively mid-stride walking pose, "
    "full body head-to-toe clearly visible"
)

PROP_STYLE_PREFIX = (
    "Quirky 2D flat-shaded cartoon RPG game sprite in the vibrant illustrated style of "
    "Robby Leonardi and Duolingo World, clean cel shading, expressive shapes"
)

BG_STYLE_PREFIX = (
    "Wide 16:9 side-scrolling 2D platformer video game background artwork in the rich illustrated style of "
    "Robby Leonardi's Interactive Resume and Rayman Legends, vibrant painterly sky & clouds, "
    "layered parallax hills & trees, lush cross-section platformer ground occupying ONLY the bottom 13% of the image, "
    "NO people, NO characters, NO words, NO letters, NO numbers, NO text anywhere"
)


ASSETS: list[dict[str, Any]] = [
    # 1. Characters (8 sprites, height=340px)
    {
        "id": "male-kdc",
        "kind": "sprite",
        "out": CHAR_DIR / "male-kdc.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            f"{CHAR_STYLE_PREFIX}, young Vietnamese male teacher with neat short dark hair, smart dark-rimmed glasses, "
            "warm confident smile, wearing a bright #F4702F orange polo shirt with crisp white collar, "
            "a small blank white-and-orange ID badge on an orange lanyard, dark navy trousers, "
            "white-and-orange sneakers, and a dark navy cross-body laptop satchel, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "male-grad",
        "kind": "sprite",
        "out": CHAR_DIR / "male-grad.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": "male-kdc",
        "prompt": (
            f"Keep the EXACT SAME young Vietnamese male character from the reference image "
            "(identical face, glasses, hair, body proportions, ink outline thickness, and three-quarter side walking pose facing RIGHT). "
            "Change ONLY his outfit to a classic dark navy graduation gown with a mortarboard graduation cap "
            "with a #F4702F orange tassel, a #F4702F orange graduation stole draped around his neck, "
            "and holding a rolled white paper diploma tied with a small orange ribbon in his hand, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "male-rain",
        "kind": "sprite",
        "out": CHAR_DIR / "male-rain.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": "male-kdc",
        "prompt": (
            f"Keep the EXACT SAME young Vietnamese male character from the reference image "
            "(identical face, glasses, dark navy trousers, white-orange sneakers, laptop satchel, proportions, and walking pose facing RIGHT). "
            "Add a cute hooded translucent amber-orange waterproof raincoat worn over his #F4702F orange polo shirt, "
            "hood up over his hair while his smiling face & glasses remain clearly visible, braving wind with 3-4 tiny crisp blue rain streaks near the hood, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "male-elite",
        "kind": "sprite",
        "out": CHAR_DIR / "male-elite.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": "male-kdc",
        "prompt": (
            f"Keep the EXACT SAME young Vietnamese male character from the reference image "
            "(identical face, glasses, #F4702F orange polo shirt, lanyard ID, navy trousers, sneakers, and walking pose facing RIGHT). "
            "Upgrade him with a heroic flowing golden-orange superhero cape fluttering dynamically behind his shoulders "
            "and a shining golden five-pointed star medal pinned proudly on his chest, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "female-kdc",
        "kind": "sprite",
        "out": CHAR_DIR / "female-kdc.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            f"{CHAR_STYLE_PREFIX}, young Vietnamese female teacher with a lively dark brown-black ponytail held by a bright #F4702F orange hair clip, "
            "warm cheerful smile, wearing a bright #F4702F orange polo shirt with white collar, "
            "a small blank white-and-orange ID badge on an orange lanyard, navy pleated midi skirt, "
            "white-and-orange sneakers, and a sleek dark navy cross-body laptop bag, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "female-grad",
        "kind": "sprite",
        "out": CHAR_DIR / "female-grad.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": "female-kdc",
        "prompt": (
            f"Keep the EXACT SAME young Vietnamese female character from the reference image "
            "(identical face, smile, hair color, body proportions, ink outline thickness, and three-quarter side walking pose facing RIGHT). "
            "Change ONLY her outfit to a classic dark navy graduation gown with a mortarboard graduation cap "
            "and a #F4702F orange tassel, a #F4702F orange graduation stole draped around her neck, "
            "and holding a rolled white paper diploma tied with an orange ribbon, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "female-rain",
        "kind": "sprite",
        "out": CHAR_DIR / "female-rain.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": "female-kdc",
        "prompt": (
            f"Keep the EXACT SAME young Vietnamese female character from the reference image "
            "(identical face, warm smile, navy pleated midi skirt, sneakers, laptop bag, proportions, and walking pose facing RIGHT). "
            "Add a cute hooded translucent amber-orange waterproof raincoat worn over her #F4702F orange polo shirt, "
            "hood up while her smiling face remains clearly visible, braving wind with 3-4 tiny crisp blue rain streaks near the hood, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "female-elite",
        "kind": "sprite",
        "out": CHAR_DIR / "female-elite.webp",
        "height": 340,
        "aspect": "1:1",
        "ref_id": "female-kdc",
        "prompt": (
            f"Keep the EXACT SAME young Vietnamese female character from the reference image "
            "(identical face, ponytail with orange clip, #F4702F orange polo shirt, navy pleated midi skirt, sneakers, and walking pose facing RIGHT). "
            "Upgrade her with a heroic flowing golden-orange superhero cape fluttering dynamically behind her shoulders "
            "and a shining golden five-pointed star medal pinned proudly on her chest, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    # 2. Props & Monsters (6 sprites)
    {
        "id": "monster-loi-mon",
        "kind": "sprite",
        "out": PROPS_DIR / "monster-loi-mon.webp",
        "height": 280,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            f"{PROP_STYLE_PREFIX}, three-quarter view facing LEFT, quirky 2D cartoon monster formed from dusty stacked antique books "
            "with thin white spider cobwebs, half-closed grumpy sleepy eyes, a rusty gear stuck behind it, "
            "and a tiny grumpy grey dust cloud hovering on top, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "monster-nang-mua",
        "kind": "sprite",
        "out": PROPS_DIR / "monster-nang-mua.webp",
        "height": 280,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            f"{PROP_STYLE_PREFIX}, three-quarter view facing LEFT, quirky 2D cartoon weather monster split humorously into two halves: "
            "one half is a blazing bright orange-yellow sun with spiky rays, and the other half is a slate-blue storm cloud "
            "with cheeky furrowed eyes and two tiny bright yellow lightning bolts underneath, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "monster-bao-cong-nghe",
        "kind": "sprite",
        "out": PROPS_DIR / "monster-bao-cong-nghe.webp",
        "height": 280,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            f"{PROP_STYLE_PREFIX}, three-quarter view facing LEFT, quirky 2D cartoon glitch-robot monster built from "
            "tangled colorful electric cables, spinning brass gears, antenna sparks, and dizzy cyan digital screen eyes (no text on screen), "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "monster-bo-ngo",
        "kind": "sprite",
        "out": PROPS_DIR / "monster-bo-ngo.webp",
        "height": 280,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            f"{PROP_STYLE_PREFIX}, three-quarter view facing LEFT, cute quirky 2D cartoon purple shadow-slime monster "
            "with big nervous wide googly eyes, shy blushing cheeks, and two springy antennae topped with glowing question-mark hooks, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "monster-qua-tai",
        "kind": "sprite",
        "out": PROPS_DIR / "monster-qua-tai.webp",
        "height": 280,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            f"{PROP_STYLE_PREFIX}, three-quarter view facing LEFT, quirky 2D cartoon golem monster made of "
            "towering teetering stacks of blank colorful paper folders with tiny flailing arms and a ringing classic red-orange twin-bell alarm clock head, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    {
        "id": "kdc-balloon",
        "kind": "sprite",
        "out": PROPS_DIR / "kdc-balloon.webp",
        "height": 380,
        "aspect": "1:1",
        "ref_id": None,
        "prompt": (
            "Vibrant 2D game illustrated Hot Air Balloon sprite in Robby Leonardi and Duolingo World style, "
            "bold clean dark ink outlines (#1E293B), bright #F4702F orange and warm #FCD1A6 cream vertical striped balloon dome "
            "with three subtle glowing curved signal-wave arcs painted in the center, warm glowing yellow burner flame underneath, "
            "sturdy ropes holding a woven warm-brown wicker passenger basket at the bottom, "
            "COMPLETELY EMPTY basket with NO people, NO characters inside, "
            f"{SPRITE_ISOLATION_SUFFIX}"
        ),
    },
    # 3. Wide 16:9 Backdrops (6 RGB WebP assets, 1440x810)
    {
        "id": "stage0-campus",
        "kind": "bg",
        "out": BG_DIR / "stage0-campus.webp",
        "width": 1440,
        "height": 810,
        "aspect": "16:9",
        "ref_id": None,
        "prompt": (
            f"{BG_STYLE_PREFIX}, full-bleed edge-to-edge framing with NO black bars or borders. Scene: bright sunny golden-morning campus panorama — "
            "classic red-brick arched campus iron gate on the far left with a completely blank smooth stone pediment featuring ONLY a round clock icon and leaf relief (strictly NO carved words, NO school sign, NO letters anywhere on the gate), "
            "winding stone park footpath across sunlit green lawns and geometric trees in the middle, "
            "and a sleek glowing bright-orange (#F4702F) futuristic concentric-arc tech portal gateway on the right; "
            "crisp layered earth-and-grass platformer cross-section occupying ONLY the bottom 13%."
        ),
    },
    {
        "id": "stage1-hub",
        "kind": "bg",
        "out": BG_DIR / "stage1-hub.webp",
        "width": 1440,
        "height": 810,
        "aspect": "16:9",
        "ref_id": None,
        "prompt": (
            f"{BG_STYLE_PREFIX}. Scene: bright EdTech creative campus under sunny sky — "
            "modern orange-and-glass tech innovation hub building on the left with glowing warm windows and signal antenna waves, "
            "stylized geometric digital trees in the center, and four colorful Mario/Robby-Leonardi style glossy vertical energy pipes (sky blue, violet, emerald green, vibrant orange) "
            "rising along the grassy cross-section ground rail on the right."
        ),
    },
    {
        "id": "stage2-journey",
        "kind": "bg",
        "out": BG_DIR / "stage2-journey.webp",
        "width": 1440,
        "height": 810,
        "aspect": "16:9",
        "ref_id": None,
        "prompt": (
            f"{BG_STYLE_PREFIX}. Scene: continuous left-to-right panoramic journey showing three weather zones seamlessly blended — "
            "left third has a bright golden sunny countryside road under warm amber sky, "
            "middle third transitions into dramatic dark slate-blue rainstorm clouds with diagonal rain streaks and highway guardrails, "
            "right third transitions into a cozy starry indigo night study pavilion featuring an ornate wooden desk with a glowing warm orange lamp and an open glowing blue laptop screen; "
            "continuous dark-asphalt and warm-wood platformer ground rail occupying ONLY the bottom 13%."
        ),
    },
    {
        "id": "stage3-classroom",
        "kind": "bg",
        "out": BG_DIR / "stage3-classroom.webp",
        "width": 1440,
        "height": 810,
        "aspect": "16:9",
        "ref_id": None,
        "prompt": (
            "Wide 16:9 side-scrolling 2D platformer video game INDOOR classroom artwork in the rich illustrated style of "
            "Robby Leonardi's Interactive Resume and Rayman Legends, full-bleed edge-to-edge framing with NO black bars or borders. "
            "Completely enclosed cozy sunlit indoor classroom interior: warm cream indoor ceiling across the entire top edge with wooden ceiling beams and warm hanging pendant lamps, "
            "large sunlit arched classroom windows on the left wall looking outside onto blue sky and green treetops, "
            "warm cream plaster back wall featuring a large wooden-framed emerald-green chalkboard in the center decorated ONLY with chalk icons of stars, lightbulbs, and geometric waves (NO words or letters), "
            "colorful festive orange and cream triangular bunting flags strung beneath the ceiling cornice, "
            "and a polished warm honey-wood floor cross-section occupying ONLY the bottom 13%. "
            "NO open sky above the room, NO outdoor hills inside or above the wall, NO people, NO characters, NO words, NO letters, NO numbers, NO text anywhere."
        ),
    },
    {
        "id": "stage4-arena",
        "kind": "bg",
        "out": BG_DIR / "stage4-arena.webp",
        "width": 1440,
        "height": 810,
        "aspect": "16:9",
        "ref_id": None,
        "prompt": (
            f"{BG_STYLE_PREFIX}. Scene: dramatic 2D RPG battle arena under deep navy-indigo to fiery burnt-orange twilight sky — "
            "mystical floating dark-stone temple pillars with glowing orange and cyan crystal veins hovering symmetrically in the midground, "
            "subtle glowing concentric horizon wave rings behind, and a sleek glowing orange-and-cyan neon grid battle platform floor occupying ONLY the bottom 13%."
        ),
    },
    {
        "id": "stage5-sky",
        "kind": "bg",
        "out": BG_DIR / "stage5-sky.webp",
        "width": 1440,
        "height": 810,
        "aspect": "16:9",
        "ref_id": None,
        "prompt": (
            "Full-bleed borderless edge-to-edge 16:9 side-scrolling 2D platformer video game sky artwork filling every corner of the frame with NO black letterbox bars, NO top or bottom margins, NO borders, "
            "in the rich illustrated style of Robby Leonardi and Rayman Legends: "
            "dreamy painted golden-hour sunset transitioning smoothly from soft twilight indigo-violet at the very top edge to warm peach, coral, and amber gold down to the very bottom edge, "
            "filled with layered fluffy peach, cream, and lavender clouds and dozens of tiny warm glowing paper sky lanterns drifting gently upward, "
            "subtle cloud-bank horizon along the bottom 13%, NO people, NO characters, NO balloons, NO words, NO letters, NO text anywhere."
        ),
    },
]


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
        for attempt in range(2):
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
                if err.code in (429, 500, 502, 503, 504) and attempt == 0:
                    time.sleep(3)
                    continue
                break
            except Exception as err:  # noqa: BLE001
                last_err = err
                print(f"[WARN] Lỗi gọi {model} (lần {attempt + 1}): {err}", file=sys.stderr)
                if attempt == 0:
                    time.sleep(2)
                    continue
                break

    raise RuntimeError(f"Cả 2 model ({', '.join(MODELS)}) đều thất bại: {last_err}")


def cutout_white_bg_to_webp(raw_png_path: Path, out_webp_path: Path, target_height: int) -> tuple[int, int, int]:
    """Tách nền trắng thuần bằng BFS 4-connected từ 4 viền + khử quầng anti-halo 1-2px."""
    with Image.open(raw_png_path) as im:
        rgb_img = im.convert("RGB")
        arr = np.array(rgb_img, dtype=np.uint8)

    h, w, _ = arr.shape
    min_c = arr.min(axis=2)
    max_c = arr.max(axis=2)
    is_white_neutral = ((min_c >= 232) & ((max_c - min_c) <= 26)).astype(np.uint8)

    # Connected components 4-neighbor tương đương BFS từ toàn bộ 4 viền ảnh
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

    alpha = np.where(bg_mask, 0, 255).astype(np.float32)

    # Anti-halo pass: làm mềm alpha trong vùng viền 1-2px giáp nền trong suốt nếu min(R,G,B) >= 225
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

    # Loại bỏ hạt nhiễu rời rạc cực nhỏ ở ngoài biên (< 60 px) để không làm lệch bbox
    fg_bin = (alpha > 12).astype(np.uint8)
    fg_n, fg_labels, fg_stats, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
    if fg_n > 2:
        max_area = int(fg_stats[1:, cv2.CC_STAT_AREA].max())
        min_keep = max(48, int(max_area * 0.002))
        for lbl in range(1, fg_n):
            if fg_stats[lbl, cv2.CC_STAT_AREA] < min_keep:
                alpha[fg_labels == lbl] = 0.0

    rgba = np.dstack([arr, np.clip(np.round(alpha), 0, 255).astype(np.uint8)])
    pil_rgba = Image.fromarray(rgba, mode="RGBA")

    bbox = pil_rgba.getbbox()
    if bbox is None:
        raise RuntimeError(f"Ảnh {raw_png_path.name} bị trống hoàn toàn sau khi tách nền!")

    # Crop sát nhân vật/vật thể + chừa lề 8px trái/phải/trên và 4px đáy
    cropped = pil_rgba.crop(bbox)
    cw, ch = cropped.size
    canvas = Image.new("RGBA", (cw + 16, ch + 12), (0, 0, 0, 0))
    canvas.paste(cropped, (8, 8))

    # Resize theo đúng chiều cao mục tiêu giữ nguyên tỷ lệ
    out_w = max(1, round(canvas.width * target_height / canvas.height))
    resized = canvas.resize((out_w, target_height), Image.Resampling.LANCZOS)

    out_webp_path.parent.mkdir(parents=True, exist_ok=True)
    resized.save(out_webp_path, format="WEBP", quality=82, method=6)
    return out_w, target_height, out_webp_path.stat().st_size


def convert_bg_to_webp(raw_png_path: Path, out_webp_path: Path, target_w: int, target_h: int) -> tuple[int, int, int]:
    with Image.open(raw_png_path) as im:
        rgb = im.convert("RGB")
        # Fit đúng tỷ lệ 16:9 giữ trọng tâm phần đáy (nền đường 13%) không bị méo hình
        fitted = ImageOps.fit(
            rgb,
            (target_w, target_h),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, 0.72),
        )
    out_webp_path.parent.mkdir(parents=True, exist_ok=True)
    fitted.save(out_webp_path, format="WEBP", quality=76, method=6)
    return target_w, target_h, out_webp_path.stat().st_size


def main() -> int:
    parser = argparse.ArgumentParser(description="Sinh WorkArt 2D Game WebP bằng Gemini Image API")
    parser.add_argument(
        "--only",
        type=str,
        default="",
        help="Danh sách id cách nhau bởi dấu phẩy nếu chỉ muốn sinh/tái tạo lại vài asset.",
    )
    parser.add_argument(
        "--keep-cache",
        action="store_true",
        help="Giữ lại thư mục .cache_workart/ sau khi chạy để tự kiểm tra hoặc tái tạo lẻ.",
    )
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("LỖI: Biến môi trường GEMINI_API_KEY chưa được thiết lập.", file=sys.stderr)
        return 1

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    only_set = {s.strip() for s in args.only.split(",") if s.strip()}

    targets = [a for a in ASSETS if not only_set or a["id"] in only_set]
    if not targets:
        print(f"LỖI: Không tìm thấy id nào khớp --only={args.only}", file=sys.stderr)
        return 1

    for idx, asset in enumerate(targets, start=1):
        aid = asset["id"]
        raw_png = CACHE_DIR / f"{aid}.png"
        ref_png = (CACHE_DIR / f"{asset['ref_id']}.png") if asset["ref_id"] else None

        print(f"[{idx}/{len(targets)}] Đang sinh '{aid}' (aspect={asset['aspect']}, ref={asset['ref_id']})...")
        img_bytes = call_gemini_image(
            api_key=api_key,
            prompt=asset["prompt"],
            aspect_ratio=asset["aspect"],
            ref_png_path=ref_png,
        )

        # Lưu PNG chuẩn vào .cache_workart/ (chuyển sang PNG thật sự nếu Gemini trả JPEG/WebP)
        with open(raw_png, "wb") as f:
            f.write(img_bytes)
        # Đảm bảo file raw_png thực sự là định dạng PNG chuẩn để dùng làm reference
        with Image.open(raw_png) as check_im:
            if check_im.format != "PNG":
                check_im.convert("RGBA").save(raw_png, format="PNG")

        if asset["kind"] == "sprite":
            w, h, size_b = cutout_white_bg_to_webp(raw_png, asset["out"], asset["height"])
        else:
            w, h, size_b = convert_bg_to_webp(raw_png, asset["out"], asset["width"], asset["height"])

        print(f"  -> OK {asset['out'].relative_to(WORKSPACE_ROOT)} | {w}x{h} | {size_b / 1024:.2f} KB ({size_b} B)")

        if idx < len(targets):
            time.sleep(0.8)

    # Báo cáo thống kê từng thư mục
    total_bytes = 0
    print("\n=== THỐNG KÊ PUBLIC/WORKART ===")
    for label, folder in (("char/", CHAR_DIR), ("props/", PROPS_DIR), ("bg/", BG_DIR)):
        files = sorted(folder.glob("*.webp")) if folder.exists() else []
        f_bytes = sum(p.stat().st_size for p in files)
        total_bytes += f_bytes
        print(f"- {label}: {len(files)} files | {f_bytes / 1024:.2f} KB ({f_bytes} B)")

    print(f"- TỔNG public/workart/: {total_bytes / 1024:.2f} KB ({total_bytes / (1024 * 1024):.3f} MB, {total_bytes} B)")
    if total_bytes > HARD_LIMIT_BYTES:
        print(f"CẢNH BÁO: Tổng dung lượng vượt ngưỡng 2.0 MB ({total_bytes} B)!", file=sys.stderr)
        return 1

    if not args.keep_cache and CACHE_DIR.exists():
        shutil.rmtree(CACHE_DIR, ignore_errors=True)
        print("[CLEANUP] Đã xóa .cache_workart/")

    return 0


if __name__ == "__main__":
    sys.exit(main())
