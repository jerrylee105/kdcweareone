#!/usr/bin/env python3
"""Worker Script dùng GEMINI_API_KEY để phân loại và chú thích 39 media cho Báo Tường Số.

- Đọc scripts/media_manifest.json.
- Gửi ảnh thu nhỏ (thumb / poster WebP) theo từng lô 8 ảnh qua Gemini API
  (ưu tiên gemini-3.8-flash, fallback gemini-flash-latest) với responseMimeType="application/json".
- Nếu cả 2 model đều thất bại: dừng ngay và báo lỗi (tuyệt đối không bịa chú thích).
- Xuất src/data/mediaCatalog.json đúng schema MediaItem[].
"""

from __future__ import annotations

import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = WORKSPACE_ROOT / "scripts" / "media_manifest.json"
PUBLIC_DIR = WORKSPACE_ROOT / "public"
CATALOG_OUT_PATH = WORKSPACE_ROOT / "src" / "data" / "mediaCatalog.json"

MODELS = ["gemini-3.8-flash", "gemini-flash-latest"]
BATCH_SIZE = 8
ALLOWED_CATEGORIES = ("kdc-imprint", "career-story", "classroom", "tribute")
TARGET_FEATURED_COUNT = 12


SYSTEM_PROMPT = """Bạn là biên tập viên ảnh giáo dục trung thực cho Báo tường số 20/11 "Vượt Nắng Thắng Mưa — Đưa Đò Kỹ Năng Số" của đội ngũ giáo viên KDC Education (chuyên dạy Kỹ năng số & Ứng dụng AI).

NHIỆM VỤ:
Với mỗi ảnh hoặc khung hình poster video được cung cấp, hãy phân tích hình ảnh thực tế và trả về mảng JSON gồm đúng các item trong lô đó.

PHÂN LOẠI `category` (chỉ chọn đúng 1 trong 4 giá trị sau):
1. "kdc-imprint": Hoạt động tập thể, dấu ấn thương hiệu áo cam KDC Education, sự kiện/hội thảo, đồng phục hoặc bảng hiệu KDC, hoạt động gắn kết đội ngũ giáo viên ngoài giờ hoặc tại đơn vị.
2. "career-story": Khoảnh khắc đời thường và nỗ lực phía sau bục giảng — thầy cô chuẩn bị giáo án, làm việc với laptop, di chuyển nắng mưa đến trường, trao đổi chuyên môn, hoặc tự học/nghiên cứu.
3. "classroom": Không khí lớp học, thầy cô đang giảng dạy hoặc hướng dẫn học sinh thực hành máy tính, kỹ năng số, lập trình, AI, hoạt động nhóm trên lớp.
4. "tribute": Hoa, thiệp chúc mừng, quà tri ân 20/11, khoảnh khắc thầy trò rạng rỡ bên hoa/quà, chân dung nụ cười ấm áp mang sắc thái tri ân Ngày Nhà giáo Việt Nam.

QUY TẮC VIẾT `caption` (CỰC KỲ QUAN TRỌNG):
- Viết bằng tiếng Việt tự nhiên, ấm áp, chân thực, độ dài TỪ 12 ĐẾN 25 TỪ.
- CHỈ mô tả đúng những gì nhìn thấy rõ ràng trong ảnh/poster.
- TUYỆT ĐỐI KHÔNG BỊA ĐẶT: không tự đặt tên trường học, tên địa phương, tên giáo viên, tên học sinh, mã lớp hay giải thưởng giả nếu không hiển thị rõ ràng, đọc được chính xác trên ảnh.
- Tránh sáo rỗng AI; dùng động từ và chi tiết quan sát trực tiếp (ví dụ: trang phục áo cam, bảng chiếu, máy tính, bó hoa, nụ cười, ánh đèn lớp học).

QUY TẮC `tags`, `clarity_score`, `scene_group`:
- `tags`: mảng gồm 2 đến 3 thẻ ngắn bằng tiếng Việt (ví dụ: ["giáo viên KDC", "lớp học số", "hướng dẫn thực hành"]).
- `clarity_score`: số nguyên từ 1 đến 10 đánh giá độ rõ nét, ánh sáng, bố cục và tính biểu cảm làm ảnh nổi bật.
- `scene_group`: chuỗi slug ngắn mô tả bối cảnh chính (ví dụ: "lop-hoc-may-tinh-1", "tang-hoa-20-11", "dong-doi-ao-cam") để nhận biết các ảnh chụp liên tiếp cùng một góc/khoảnh khắc nhằm tránh chọn trùng lặp vào mục nổi bật.
"""


RESPONSE_SCHEMA = {
    "type": "ARRAY",
    "items": {
        "type": "OBJECT",
        "properties": {
            "id": {"type": "STRING"},
            "category": {
                "type": "STRING",
                "enum": list(ALLOWED_CATEGORIES),
            },
            "caption": {"type": "STRING"},
            "tags": {
                "type": "ARRAY",
                "items": {"type": "STRING"},
            },
            "clarity_score": {"type": "INTEGER"},
            "scene_group": {"type": "STRING"},
        },
        "required": ["id", "category", "caption", "tags", "clarity_score", "scene_group"],
    },
}


def call_gemini(model: str, api_key: str, parts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        f"?key={api_key}"
    )
    payload = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
            "responseSchema": RESPONSE_SCHEMA,
        },
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        raw_text = resp.read().decode("utf-8")

    data = json.loads(raw_text)
    candidates = data.get("candidates") or []
    if not candidates:
        raise RuntimeError(f"Model {model} không trả về candidates: {raw_text[:400]}")
    text = candidates[0]["content"]["parts"][0]["text"]
    parsed = json.loads(text)
    if not isinstance(parsed, list):
        raise RuntimeError(f"Kết quả JSON không phải list: {type(parsed)}")
    return parsed


def analyze_batch(batch: list[dict[str, Any]], api_key: str) -> dict[str, dict[str, Any]]:
    parts: list[dict[str, Any]] = [
        {
            "text": (
                f"Hãy phân tích đúng {len(batch)} mục media sau đây và trả về JSON array "
                f"với đúng các id: {[item['id'] for item in batch]}."
            )
        }
    ]

    for item in batch:
        thumb_rel = item["thumb"].lstrip("/")
        thumb_path = PUBLIC_DIR / thumb_rel
        if not thumb_path.is_file():
            raise FileNotFoundError(f"Không tìm thấy file ảnh thumb: {thumb_path}")
        b64 = base64.b64encode(thumb_path.read_bytes()).decode("ascii")
        media_kind = "Khung hình poster của video" if item["type"] == "video" else "Ảnh chụp"
        parts.append(
            {
                "text": (
                    f"ITEM id='{item['id']}' | type='{item['type']}' | "
                    f"size={item['width']}x{item['height']} ({media_kind})"
                )
            }
        )
        parts.append(
            {
                "inline_data": {
                    "mime_type": "image/webp",
                    "data": b64,
                }
            }
        )

    expected_ids = {item["id"] for item in batch}
    last_error: Exception | None = None

    for model in MODELS:
        for attempt in range(2):
            try:
                rows = call_gemini(model, api_key, parts)
                by_id: dict[str, dict[str, Any]] = {}
                for row in rows:
                    rid = str(row.get("id", "")).strip()
                    cat = str(row.get("category", "")).strip()
                    caption = " ".join(str(row.get("caption", "")).split())
                    tags = [
                        " ".join(str(t).split())
                        for t in (row.get("tags") or [])
                        if str(t).strip()
                    ][:3]
                    if rid not in expected_ids:
                        continue
                    if cat not in ALLOWED_CATEGORIES:
                        raise ValueError(f"Category không hợp lệ cho {rid}: {cat}")
                    if not caption:
                        raise ValueError(f"Caption rỗng cho {rid}")
                    if len(tags) < 2:
                        raise ValueError(f"Thiếu tags cho {rid}: {tags}")
                    by_id[rid] = {
                        "category": cat,
                        "caption": caption,
                        "tags": tags,
                        "clarity_score": int(row.get("clarity_score", 5)),
                        "scene_group": str(row.get("scene_group", rid)).strip().lower(),
                    }

                if set(by_id.keys()) != expected_ids:
                    missing = sorted(expected_ids - set(by_id.keys()))
                    raise ValueError(f"Model {model} trả thiếu id: {missing}")

                print(f"[GEMINI:{model}] Thành công batch {sorted(expected_ids)}")
                return by_id
            except urllib.error.HTTPError as err:
                err_body = err.read().decode("utf-8", errors="replace")[:500]
                last_error = RuntimeError(f"HTTP {err.code} từ {model}: {err_body}")
                print(f"[WARN] {last_error}", file=sys.stderr)
                if err.code in (429, 500, 502, 503, 504) and attempt == 0:
                    time.sleep(3)
                    continue
                break
            except Exception as err:  # noqa: BLE001
                last_error = err
                print(f"[WARN] Lỗi khi gọi {model} (lần {attempt + 1}): {err}", file=sys.stderr)
                if attempt == 0:
                    time.sleep(2)
                    continue
                break

    raise RuntimeError(
        f"TẤT CẢ MODEL ({', '.join(MODELS)}) ĐỀU THẤT BẠI ở batch {sorted(expected_ids)}: {last_error}"
    )


def select_featured_ids(
    items: list[dict[str, Any]],
    analysis: dict[str, dict[str, Any]],
    target_count: int = TARGET_FEATURED_COUNT,
) -> set[str]:
    """Chọn đúng 12 ảnh/video nổi bật, không trùng cảnh, phân bổ đều qua các chuyên mục."""
    by_cat: dict[str, list[dict[str, Any]]] = {cat: [] for cat in ALLOWED_CATEGORIES}
    for item in items:
        meta = analysis[item["id"]]
        by_cat[meta["category"]].append(
            {
                "id": item["id"],
                "type": item["type"],
                "score": meta["clarity_score"] + (1 if item["type"] == "video" else 0),
                "scene_group": meta["scene_group"],
                "category": meta["category"],
            }
        )

    for cat in ALLOWED_CATEGORIES:
        by_cat[cat].sort(key=lambda x: (-x["score"], x["id"]))

    selected: list[str] = []
    used_ids: set[str] = set()
    used_scenes: set[str] = set()

    # Vòng 1: lấy luân phiên từng chuyên mục, ưu tiên cảnh chưa trùng và điểm cao nhất
    progress = True
    while len(selected) < target_count and progress:
        progress = False
        for cat in ALLOWED_CATEGORIES:
            if len(selected) >= target_count:
                break
            pick = next(
                (
                    cand
                    for cand in by_cat[cat]
                    if cand["id"] not in used_ids and cand["scene_group"] not in used_scenes
                ),
                None,
            )
            if pick:
                selected.append(pick["id"])
                used_ids.add(pick["id"])
                used_scenes.add(pick["scene_group"])
                progress = True

    # Vòng 2 (nếu số scene khác nhau < 12): nới điều kiện trùng scene nhưng vẫn giữ luân phiên chuyên mục
    while len(selected) < target_count:
        added = False
        for cat in ALLOWED_CATEGORIES:
            if len(selected) >= target_count:
                break
            pick = next((cand for cand in by_cat[cat] if cand["id"] not in used_ids), None)
            if pick:
                selected.append(pick["id"])
                used_ids.add(pick["id"])
                added = True
        if not added:
            break

    return used_ids


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("LỖI: Biến môi trường GEMINI_API_KEY đang trống hoặc chưa được thiết lập.", file=sys.stderr)
        return 1

    if not MANIFEST_PATH.is_file():
        print(f"LỖI: Không tìm thấy {MANIFEST_PATH}. Hãy chạy convert_media.py trước.", file=sys.stderr)
        return 1

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    items: list[dict[str, Any]] = manifest.get("items", [])
    if not items:
        print("LỖI: Manifest rỗng.", file=sys.stderr)
        return 1

    analysis: dict[str, dict[str, Any]] = {}
    for start in range(0, len(items), BATCH_SIZE):
        batch = items[start : start + BATCH_SIZE]
        batch_result = analyze_batch(batch, api_key)
        analysis.update(batch_result)

    featured_ids = select_featured_ids(items, analysis, target_count=TARGET_FEATURED_COUNT)

    catalog: list[dict[str, Any]] = []
    for item in items:
        meta = analysis[item["id"]]
        entry: dict[str, Any] = {
            "id": item["id"],
            "type": item["type"],
            "src": item["src"],
            "thumb": item["thumb"],
            "width": item["width"],
            "height": item["height"],
        }
        if item["type"] == "video" and "durationSec" in item:
            entry["durationSec"] = item["durationSec"]
        entry["category"] = meta["category"]
        entry["featured"] = item["id"] in featured_ids
        entry["caption"] = meta["caption"]
        entry["tags"] = meta["tags"]
        catalog.append(entry)

    CATALOG_OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    CATALOG_OUT_PATH.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")

    cat_counts = Counter(x["category"] for x in catalog)
    feat_counts = Counter(x["category"] for x in catalog if x["featured"])
    print(f"[DONE] Đã ghi {len(catalog)} mục vào {CATALOG_OUT_PATH.relative_to(WORKSPACE_ROOT)}")
    print(f"[DIST] Phân bố chuyên mục: {dict(cat_counts)}")
    print(f"[FEAT] Featured ({len(featured_ids)} mục): {dict(feat_counts)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
