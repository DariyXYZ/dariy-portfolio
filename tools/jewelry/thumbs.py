"""Мелкие миниатюры главного экрана из больших: thumbs и thumbs-day (480) -> thumbs-small/night и day (192). python tools/jewelry/thumbs.py"""
from pathlib import Path
from PIL import Image
import numpy as np


def fade(image, zone=0.1):
    """Засвет гаснет к краю кадра, иначе он обрывается ровной линией. Само изделие (непрозрачное) не трогаем."""
    a = np.asarray(image.convert("RGBA")).astype(float)
    h, w = a.shape[:2]
    y, x = np.mgrid[:h, :w]
    edge = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h) / zone
    smooth = lambda t: (lambda q: q * q * (3 - 2 * q))(np.clip(t, 0, 1))
    solid = smooth((a[..., 3] - 190) / 60)
    a[..., 3] *= solid + (1 - solid) * smooth(edge)
    return Image.fromarray(a.round().astype("uint8"))


root = Path(__file__).resolve().parents[2] / "public" / "jewelry"
for source, light in (("thumbs", "night"), ("thumbs-day", "day")):
    out = root / "thumbs-small" / light
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.webp"):
        if not (root / source / old.name).exists():
            old.unlink()
    for file in (root / source).glob("*.webp"):
        fade(Image.open(file).convert("RGBA").resize((192, 192), Image.LANCZOS)).save(out / file.name, quality=82, method=6)
    print(light, sum(f.stat().st_size for f in out.glob("*.webp")) // 1024, "КБ")
