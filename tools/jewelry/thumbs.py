"""Мелкие миниатюры главного экрана из больших: thumbs и thumbs-day (480) -> thumbs-small/night и day (192). python tools/jewelry/thumbs.py"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2] / "public" / "jewelry"
for source, light in (("thumbs", "night"), ("thumbs-day", "day")):
    out = root / "thumbs-small" / light
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.webp"):
        if not (root / source / old.name).exists():
            old.unlink()
    for file in (root / source).glob("*.webp"):
        Image.open(file).resize((192, 192), Image.LANCZOS).save(out / file.name, quality=82, method=6)
    print(light, sum(f.stat().st_size for f in out.glob("*.webp")) // 1024, "КБ")
