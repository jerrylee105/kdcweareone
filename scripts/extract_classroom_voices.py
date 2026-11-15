"""Extract and normalize Stage 3 classroom voice clips from raw WAV recordings."""

from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
MEDIA_DIR = ROOT / "public" / "media"
OUT_DIR = MEDIA_DIR / "voices"

CLIPS: list[tuple[str, str, float, float]] = [
    # Trường hợp 1: Nhân vật Thầy giáo (gender === 'male')
    ("stage3-male-student-1.mp3", "Generated Audio November 15, 2026 - 8_33AM.wav", 0.22, 2.85),
    ("stage3-male-student-2.mp3", "Generated Audio November 15, 2026 - 8_33AM.wav", 3.18, 5.10),
    ("stage3-male-student-3.mp3", "Generated Audio November 15, 2026 - 8_33AM.wav", 5.52, 7.35),
    ("stage3-male-student-4.mp3", "Generated Audio November 15, 2026 - 8_33AM.wav", 7.82, 9.75),
    ("stage3-teacher-male.mp3", "Generated Audio November 15, 2026 - 8_33AM.wav", 10.12, 14.08),
    # Trường hợp 2: Nhân vật Cô giáo (gender === 'female')
    ("stage3-female-student-1.mp3", "Generated Audio November 15, 2026 - 8_58AM.wav", 0.10, 2.98),
    ("stage3-female-student-2.mp3", "Generated Audio November 15, 2026 - 8_58AM.wav", 3.20, 5.26),
    ("stage3-female-student-3.mp3", "Generated Audio November 15, 2026 - 8_58AM.wav", 5.56, 7.42),
    ("stage3-female-student-4.mp3", "Generated Audio November 15, 2026 - 8_58AM.wav", 7.70, 10.02),
    ("stage3-teacher-female.mp3", "giongcogiaomoiquetmaqr.wav", 0.16, 4.98),
    # Đồng thanh cuối buổi (dùng chung cho cả 2 trường hợp)
    ("stage3-unison-girl.mp3", "Generated Audio November 15, 2026 - 8_39AM.wav", 0.02, 2.38),
    ("stage3-unison-boy.mp3", "Generated Audio November 15, 2026 - 8_40AM.wav", 0.14, 1.88),
]


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for existing in OUT_DIR.iterdir():
        if existing.is_file():
            existing.unlink()

    for out_name, src_filename, start_sec, end_sec in CLIPS:
        src_path = MEDIA_DIR / src_filename
        if not src_path.exists():
            print(f"Missing source file: {src_path}", file=sys.stderr)
            return 1

        out_path = OUT_DIR / out_name
        dur = round(end_sec - start_sec, 3)
        fade_out_st = round(max(0.0, dur - 0.020), 3)

        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            str(src_path),
            "-af",
            (
                f"atrim=start={start_sec:.3f}:end={end_sec:.3f},"
                "asetpts=PTS-STARTPTS,"
                f"afade=t=in:st=0:d=0.015,afade=t=out:st={fade_out_st:.3f}:d=0.020"
            ),
            "-ar",
            "44100",
            "-ac",
            "1",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            str(out_path),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            print(f"ffmpeg failed for {out_name}:\n{res.stderr}", file=sys.stderr)
            return res.returncode

        print(f"Generated {out_path.name} (expected dur={dur:.3f}s)")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
