"""python renders.py <папка photo-prompts>: ужимает final.png в public/jewelry/renders/ и пишет renders.json. Берёт только кадры из picks.txt (строка = серия/изделие): у одной коллекции один стиль, остальные кадры на сайт не идут."""
import hashlib, json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/jewelry/renders"
OUT.mkdir(exist_ok=True)
shots: dict[str, list[dict]] = {}
for old in OUT.glob("*.webp"):
    old.unlink()
SOURCE = Path(sys.argv[1])
files = [SOURCE / line / "final.png" for line in (SOURCE / "picks.txt").read_text().split()]


def shrink(file: Path) -> dict:
    image = Image.open(file).convert("RGB")
    image.thumbnail((1448, 1448), Image.LANCZOS)
    # отпечаток в имени: переснятый кадр не застрянет в кэше браузера
    mark = hashlib.md5(file.read_bytes()).hexdigest()[:6]
    name = f"{file.parent.name}-{file.parents[1].name[3:]}-{mark}.webp"
    image.save(OUT / name, quality=84, method=6)
    return {"src": f"/jewelry/renders/{name}", "width": image.width, "height": image.height}


with ThreadPoolExecutor(6) as pool:
    for file, shot in zip(files, pool.map(shrink, files)):
        shots.setdefault(file.parent.name, []).append(shot)
(ROOT / "src/features/jewelry/renders.json").write_text(json.dumps(shots, indent=2) + "\n", encoding="utf-8", newline="\n")
print(len(shots), "pieces", sum(map(len, shots.values())), "shots", sum(f.stat().st_size for f in OUT.iterdir()) // 1024, "KB")
