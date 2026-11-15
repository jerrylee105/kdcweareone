"""Generate KDC/KDI hot air balloons with official logos and navy-shirt KDI teacher sprites."""

from collections import deque
from pathlib import Path
import shutil
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
WORKART = ROOT / "public" / "workart"
RAW_ASSETS = ROOT / "scripts" / "assets"


def rgb_to_hsv_np(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Convert uint8 RGB (H, W, 3) to float32 H [0, 360), S [0, 1], V [0, 1]."""
    arr = rgb.astype(np.float32) / 255.0
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    cmax = np.max(arr, axis=-1)
    cmin = np.min(arr, axis=-1)
    delta = cmax - cmin

    h = np.zeros_like(cmax)
    nonzero = delta > 1e-6

    mask_r = nonzero & (cmax == r)
    mask_g = nonzero & (cmax == g)
    mask_b = nonzero & (cmax == b)

    h[mask_r] = 60.0 * (((g[mask_r] - b[mask_r]) / delta[mask_r]) % 6.0)
    h[mask_g] = 60.0 * (((b[mask_g] - r[mask_g]) / delta[mask_g]) + 2.0)
    h[mask_b] = 60.0 * (((r[mask_b] - g[mask_b]) / delta[mask_b]) + 4.0)

    s = np.where(cmax > 1e-6, delta / (cmax + 1e-8), 0.0)
    return h, s, cmax


def hsv_to_rgb_np(h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    """Convert float32 H [0, 360), S [0, 1], V [0, 1] back to uint8 RGB."""
    c = v * s
    x = c * (1.0 - np.abs(((h / 60.0) % 2.0) - 1.0))
    m = v - c

    rp = np.zeros_like(v)
    gp = np.zeros_like(v)
    bp = np.zeros_like(v)

    for lo, hi, vals in [
        (0, 60, (c, x, 0)),
        (60, 120, (x, c, 0)),
        (120, 180, (0, c, x)),
        (180, 240, (0, x, c)),
        (240, 300, (x, 0, c)),
        (300, 360, (c, 0, x)),
    ]:
        mask = (h >= lo) & (h < hi)
        rp[mask] = vals[0][mask] if isinstance(vals[0], np.ndarray) else vals[0]
        gp[mask] = vals[1][mask] if isinstance(vals[1], np.ndarray) else vals[1]
        bp[mask] = vals[2][mask] if isinstance(vals[2], np.ndarray) else vals[2]

    rgb = np.stack([rp + m, gp + m, bp + m], axis=-1)
    return np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)


def ensure_raw_balloon_backup() -> Path:
    """Back up the untouched source KDC balloon outside public/workart before overwriting it."""
    RAW_ASSETS.mkdir(parents=True, exist_ok=True)
    raw_path = RAW_ASSETS / "kdc-balloon-raw.webp"
    src_path = WORKART / "props" / "kdc-balloon.webp"
    if not raw_path.exists():
        shutil.copy2(src_path, raw_path)
    return raw_path


def load_clean_balloon_arrays() -> tuple[np.ndarray, np.ndarray]:
    """Load the raw KDC balloon RGBA arrays with the legacy yellow WiFi icon painted over and trapped cable-bay white removed."""
    raw_path = ensure_raw_balloon_backup()
    balloon = Image.open(raw_path).convert("RGBA")
    arr = np.array(balloon)
    h_img, w_img = arr.shape[:2]

    rgb = arr[..., :3]
    alpha = arr[..., 3]

    ys = np.arange(h_img)[:, None]
    xs = np.arange(w_img)[None, :]
    wifi_roi = (ys >= 84) & (ys <= 134) & (xs >= 90) & (xs <= 158)
    # Fill yellow wave strokes with clean vertical stripe values sampled right above at y=80.
    fill_row = rgb[80:81, :, :].repeat(h_img, axis=0)
    yellow_arc = wifi_roi & (rgb[..., 0] > 180) & (rgb[..., 1] > 142) & (rgb[..., 2] < 145)
    rgb_clean = np.where(yellow_arc[..., None], fill_row, rgb)

    rgb_f = rgb_clean.astype(np.float32)
    alpha_clean = alpha.copy()
    lum = 0.299 * rgb_f[..., 0] + 0.587 * rgb_f[..., 1] + 0.114 * rgb_f[..., 2]

    # Stop at transparent pixels, dark cable ink (lum < 135), or warm yellow burner flame ((R - B) > 26 in y >= 268)
    stoppable = (
        (alpha_clean < 10)
        | (lum < 135.0)
        | ((ys >= 268) & ((rgb_f[..., 0] - rgb_f[..., 2]) > 26.0))
    )
    fillable = (~stoppable) & (ys >= 205) & (ys <= 314)

    visited = np.zeros((h_img, w_img), dtype=bool)
    seeds = [(280, 75), (280, 160), (285, 105), (285, 140), (235, 62), (235, 184)]
    queue = deque()
    for sy, sx in seeds:
        if fillable[sy, sx]:
            visited[sy, sx] = True
            queue.append((sy, sx))

    while queue:
        cy, cx = queue.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h_img and 0 <= nx < w_img and not visited[ny, nx] and fillable[ny, nx]:
                visited[ny, nx] = True
                queue.append((ny, nx))

    alpha_clean[visited] = 0

    # Decontaminate 1px anti-aliased fringe adjacent to flooded white pockets
    padded = np.pad(visited, 1, mode="constant", constant_values=False)
    neighbor_visited = (
        padded[:-2, :-2] | padded[:-2, 1:-1] | padded[:-2, 2:]
        | padded[1:-1, :-2] | padded[1:-1, 2:]
        | padded[2:, :-2] | padded[2:, 1:-1] | padded[2:, 2:]
    )
    fringe = (~visited) & neighbor_visited & (alpha_clean > 0) & (ys >= 210) & (ys <= 313)

    # Dark cable/rim fringe pixels blended with white
    cable_fringe = fringe & ((rgb_f[..., 0] - rgb_f[..., 2]) <= 26.0) & (lum > 55.0)
    cable_alpha = np.clip((255.0 - lum) / (255.0 - 38.0), 0.0, 1.0)
    alpha_clean[cable_fringe] = np.round(cable_alpha[cable_fringe] * 255.0).astype(np.uint8)
    rgb_clean[cable_fringe] = np.array([28, 39, 56], dtype=np.uint8)

    # Warm burner flame fringe pixels blended with white
    flame_fringe = fringe & (ys >= 268) & ((rgb_f[..., 0] - rgb_f[..., 2]) > 26.0)
    flame_alpha = np.clip((252.0 - rgb_f[..., 2]) / (252.0 - 125.0), 0.12, 1.0)
    alpha_clean[flame_fringe] = np.round(flame_alpha[flame_fringe] * 255.0).astype(np.uint8)
    for ch in range(3):
        unprem = (rgb_f[..., ch] - (1.0 - flame_alpha) * 255.0) / np.maximum(flame_alpha, 0.12)
        rgb_clean[flame_fringe, ch] = np.clip(np.round(unprem[flame_fringe]), 0, 255).astype(np.uint8)

    return rgb_clean, alpha_clean


def overlay_logo_badge(result: Image.Image, logo_path: Path) -> Image.Image:
    """Composite a crisp rounded cream pill badge containing the official brand logo onto the dome."""
    logo = Image.open(logo_path).convert("RGBA")
    bbox = logo.getbbox()
    if bbox:
        logo = logo.crop(bbox)

    badge_w, badge_h = 114, 56
    cx, cy = result.width // 2, 108
    bx0, by0 = cx - badge_w // 2, cy - badge_h // 2
    bx1, by1 = bx0 + badge_w, by0 + badge_h

    draw = ImageDraw.Draw(result)
    draw.rounded_rectangle(
        [bx0 + 1, by0 + 2, bx1 + 1, by1 + 2],
        radius=12,
        fill=(15, 23, 42, 65),
    )
    draw.rounded_rectangle(
        [bx0, by0, bx1, by1],
        radius=12,
        fill=(255, 253, 249, 252),
        outline=(30, 41, 59, 255),
        width=2,
    )

    inner_max_w = badge_w - 16
    inner_max_h = badge_h - 10
    scale = min(inner_max_w / logo.width, inner_max_h / logo.height)
    lw = max(1, int(round(logo.width * scale)))
    lh = max(1, int(round(logo.height * scale)))
    logo_resized = logo.resize((lw, lh), Image.Resampling.LANCZOS)
    result.alpha_composite(logo_resized, (cx - lw // 2, cy - lh // 2))
    return result


def generate_kdc_balloon() -> None:
    """Place the official KDC Education logo on the orange-and-cream KDC balloon."""
    rgb_clean, alpha = load_clean_balloon_arrays()
    out_path = WORKART / "props" / "kdc-balloon.webp"
    result = Image.fromarray(np.dstack([rgb_clean, alpha]), mode="RGBA")
    result = overlay_logo_badge(result, ROOT / "kdc_logo_orange.png")
    result.save(out_path, format="WEBP", quality=90, method=6)
    print(f"Saved {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


def generate_kdi_balloon() -> None:
    """Recolor KDC balloon orange stripes to KDI blue and place the official KDI logo."""
    rgb_clean, alpha = load_clean_balloon_arrays()
    out_path = WORKART / "props" / "kdi-balloon.webp"
    h_img = rgb_clean.shape[0]
    hue, sat, val = rgb_to_hsv_np(rgb_clean)

    ys = np.arange(h_img)[:, None]
    # Balloon envelope occupies y < 269; keep burner flame and wicker basket untouched.
    in_envelope = ys < 269

    warm_hue = (hue <= 48.0) | (hue >= 340.0)
    sat_w = np.clip((sat - 0.20) / 0.25, 0.0, 1.0)
    val_w = np.clip((val - 0.28) / 0.22, 0.0, 1.0)
    weight = np.where(in_envelope & warm_hue & (alpha > 10), sat_w * val_w, 0.0)

    target_h = np.full_like(hue, 214.0)
    target_s = np.clip(sat * 1.12, 0.0, 0.92)
    target_v = np.clip(val * 0.84, 0.0, 0.95)
    blue_rgb = hsv_to_rgb_np(target_h, target_s, target_v).astype(np.float32)

    blended_rgb = np.clip(
        np.round(rgb_clean.astype(np.float32) * (1.0 - weight[..., None]) + blue_rgb * weight[..., None]),
        0,
        255,
    ).astype(np.uint8)

    result = Image.fromarray(np.dstack([blended_rgb, alpha]), mode="RGBA")
    result = overlay_logo_badge(result, ROOT / "KDI-logo.png")
    result.save(out_path, format="WEBP", quality=90, method=6)
    print(f"Saved {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


def generate_kdi_teacher(gender: str) -> None:
    """Recolor KDC orange polo shirt & shoe accents to deep KDI navy nearly matching pants depth."""
    src_path = WORKART / "char" / f"{gender}-kdc.webp"
    out_path = WORKART / "char" / f"{gender}-kdi.webp"

    img = Image.open(src_path).convert("RGBA")
    arr = np.array(img)
    rgb = arr[..., :3]
    alpha = arr[..., 3]
    h_img = arr.shape[0]

    hue, sat, val = rgb_to_hsv_np(rgb)
    ys = np.arange(h_img)[:, None]

    # Shirt shoulder seams start below y=106, safely below face/cheeks/ears.
    below_head = ys >= 106
    warm_hue = (hue <= 40.0) | (hue >= 342.0)

    # Lower saturation threshold along darker seam borders eliminates warm anti-aliased edge halos.
    sat_w = np.where(
        val >= 0.62,
        np.clip((sat - 0.42) / 0.16, 0.0, 1.0),
        np.clip((sat - 0.20) / 0.16, 0.0, 1.0),
    )
    val_w = np.clip((val - 0.18) / 0.16, 0.0, 1.0)

    r_ch = rgb[..., 0].astype(np.int16)
    g_ch = rgb[..., 1].astype(np.int16)
    b_ch = rgb[..., 2].astype(np.int16)
    likely_skin = (g_ch > 158) & (b_ch > 112) & ((r_ch - g_ch) < 78) & (val > 0.58)
    light_neutral = (sat < 0.22) & (val > 0.72)

    weight = np.where(
        below_head & ~likely_skin & ~light_neutral & warm_hue & (alpha > 10),
        sat_w * val_w,
        0.0,
    )

    # Deep navy blue (~#23416E) matching pants depth (~#364053) while keeping crisp ink separation.
    target_h = np.full_like(hue, 217.0)
    target_s = np.clip(sat * 0.96, 0.55, 0.74)
    target_v = np.clip(val * 0.46, 0.18, 0.44)
    navy_rgb = hsv_to_rgb_np(target_h, target_s, target_v).astype(np.float32)

    blended_rgb = np.clip(
        np.round(rgb.astype(np.float32) * (1.0 - weight[..., None]) + navy_rgb * weight[..., None]),
        0,
        255,
    ).astype(np.uint8)

    result = Image.fromarray(np.dstack([blended_rgb, alpha]), mode="RGBA")
    result.save(out_path, format="WEBP", quality=90, method=6)
    print(f"Saved {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    generate_kdc_balloon()
    generate_kdi_balloon()
    generate_kdi_teacher("male")
    generate_kdi_teacher("female")
