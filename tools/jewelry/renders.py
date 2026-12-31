"""python renders.py <папка photo-prompts>: ужимает final.png всех серий в public/jewelry/renders/ и пишет renders.json. Первыми идут лучшие кадры из picks.txt (строка = серия/изделие), дальше по порядку серий."""
import json, sys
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
best = [SOURCE / line / "final.png" for line in (SOURCE / "picks.txt").read_text().split()]
files = best + [f for f in sorted(SOURCE.glob("[0-9]*/*/final.png")) if f not in best]


def shrink(file: Path) -> dict:
    image = Image.open(file).convert("RGB")
    image.thumbnail((1448, 1448), Image.LANCZOS)
    name = f"{file.parent.name}-{file.parents[1].name[3:]}.webp"
    image.save(OUT / name, quality=84, method=6)
    return {"src": f"/jewelry/renders/{name}", "width": image.width, "height": image.height}


with ThreadPoolExecutor(6) as pool:
    for file, shot in zip(files, pool.map(shrink, files)):
        shots.setdefault(file.parent.name, []).append(shot)
(ROOT / "src/features/jewelry/renders.json").write_text(json.dumps(shots, indent=2) + "\n", encoding="utf-8", newline="\n")
print(len(shots), "pieces", sum(map(len, shots.values())), "shots", sum(f.stat().st_size for f in OUT.iterdir()) // 1024, "KB")
