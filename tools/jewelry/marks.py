"""Проба 925 внутри колец, гравировка-плюс и маска царапин. Последний шаг после pack.py.
python marks.py имя ...   берёт чистую модель из ring-generator/marks/plain, кладёт готовую в public/jewelry/models.
После пересборки изделия новую модель из pack.py сначала положить в plain (site.sh делает это сам).

Гравировка вдавлена в саму сетку: треугольники под знаком режутся по его контуру, дно опускается, стенки чуть раскрыты.
Замкнутость модели не нужна. Дно не темнее металла вокруг: чёрным его делает только режим чернения."""
import os, shutil, subprocess, sys, tempfile
from functools import lru_cache
from pathlib import Path
import numpy as np, shapely, trimesh
from matplotlib.font_manager import FontProperties
from matplotlib.textpath import TextPath
from shapely.geometry import Polygon, box

SITE = Path(__file__).resolve().parents[2] / "public" / "jewelry" / "models"
PLAIN = Path(os.environ.get("JEWELRY_PLAIN", "C:/VS Code/workfiles/research/jewelry-portfolio/ring-generator/marks/plain"))
UP, FRONT = np.array([0, 1.0, 0]), np.array([0, 0, 1.0])

# Общие оси: палец вдоль Z, верх кольца по Y, зритель со стороны +Z. LIES_Z: в файле верх смотрит по Z.
LIES_Z = {"crystal-rings", "fang-crown", "square-glass", "pearl-bar", "cut-ring", "step-signet", "shift-ring", "stack-ring", "sphere-ring"}
# проба: центр отверстия, угол от низа (плюс вправо), место вдоль пальца, высота цифр, куда смотрит верх цифр
BACK, AWAY = FRONT, -FRONT
STAMPS = {
    "crystal-rings": [((-15.86, -2.04), -84, 0, 1.9, UP), ((17.24, -2.24), -84, 2.2, 1.9, UP)],   # по меткам Дария
    "flat-trio": [((-39.8, -16.39), 0, 9.2, 1.9, AWAY), ((-19.9, -13.28), 0, -9.3, 1.9, AWAY), ((21.4, -16.31), 0, .9, 1.9, AWAY)],
    "pearl-bar": [((-.09, -3.5), 0, 0, 1.7, AWAY)],
    "pearl-nest": [((.05, -2.32), 0, -.35, 1.6, AWAY)],
    "square-glass": [((-.05, -1.81), 0, 0, 1.9, AWAY)],
    "stack-ring": [((-.02, -.09), 0, 0, 1.9, BACK)],
    "step-signet": [((-.03, -1.36), 0, 0, 1.4, BACK)],
    "sphere-ring": [((-.05, -4.57), 0, 0, 1.3, BACK)],
    "shift-ring": [((-.05, -.05), 0, .1, 1.3, AWAY)],
    "cut-ring": [((-.05, -.03), 0, 0, 1.5, AWAY)],
    "plate-ring": [((.54, -5.78), 0, .7, 1.2, AWAY)],
    "skyline-ring": [((1.53, -6.09), 82, 2.3, 1.6, AWAY)],
    "fang-crown": [((.06, -.11), -117, -.8, 1.5, None)],                                            # вдоль зубца
}


def plus(size=1.7, w=.21):
    return box(-size / 2, -w / 2, size / 2, w / 2).union(box(-w / 2, -size / 2, w / 2, size / 2))


@lru_cache
def digits(h):
    """«925» высотой h мм, середина в нуле."""
    P = TextPath((0, 0), "925", size=100, prop=FontProperties(fname="C:/Windows/Fonts/arialbd.ttf")); g = Polygon()
    for q in P.to_polygons():
        if len(q) > 3: g = g.symmetric_difference(Polygon(q).buffer(0))
    x0, y0, x1, y1 = g.bounds
    return shapely.affinity.scale(shapely.affinity.translate(g, -(x0 + x1) / 2, -(y0 + y1) / 2), h / (y1 - y0), h / (y1 - y0), origin=(0, 0)).simplify(.004)


class Metal:
    def __init__(s, V, N, C, F): s.V, s.N, s.C, s.F = V, N, C.astype(float), F

    def hit(s, o, d):
        m = trimesh.Trimesh(s.V, s.F, process=False); at, _, tri = m.ray.intersects_location([o], [d]); k = np.argsort((at - o) @ d); return at[k], m.face_normals[tri[k]]

    def engrave(s, at, d, up, shape, deep, flare=.045):
        """at: точка поверхности, d: направление в металл, up: верх знака."""
        up = up - d * (up @ d); up /= np.linalg.norm(up); right = np.cross(d, up); top = shape.buffer(flare, join_style="mitre"); wide = top.buffer(.05)
        Q = (s.V - at) @ np.c_[right, up, d]; T = Q[s.F]; P = s.V[s.F]; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
        x0, y0, x1, y1 = wide.bounds; near = (T[:, :, 0].max(1) > x0) & (T[:, :, 0].min(1) < x1) & (T[:, :, 1].max(1) > y0) & (T[:, :, 1].min(1) < y1) & (n @ d < -.25) & (T[:, :, 2].min(1) < 1.3) & (T[:, :, 2].max(1) > -1.3)
        near = np.where(near)[0]; near = near[shapely.intersects(shapely.polygons(T[near][:, :, :2]), top)]; rim = top.boundary; wall = top.difference(shape); nv, nn, nc = [], [], []; cover = 0
        for f in near:
            t = Polygon(T[f, :, :2]); a, b, c = T[f, :, :2]; M = np.linalg.inv(np.c_[b - a, c - a])
            for kind, zone in enumerate((t.difference(top), t.intersection(wall), t.intersection(shape))):
                for g in getattr(zone, "geoms", [zone]):
                    if g.geom_type != "Polygon" or g.area < 1e-9: continue
                    for tri in shapely.constrained_delaunay_triangles(g).geoms:
                        q = np.array(tri.exterior.coords)[:3]; e = q[1:] - q[0]; cross = e[0, 0] * e[1, 1] - e[0, 1] * e[1, 0]
                        if abs(cross) < 1e-10: continue
                        w = (q - a) @ M.T; w = np.c_[1 - w.sum(1), w]; v = w @ s.V[s.F[f]]; m = w @ s.N[s.F[f]]; col = w @ s.C[s.F[f]]
                        if kind: cover += abs(cross) / 2; h = np.full(3, 1.0) if kind == 2 else np.clip(shapely.distance(rim, shapely.points(q)) / flare, 0, 1); v = v + (deep * h)[:, None] * d; col = col * [1, 0, 1, 1] + [0, 255, 0, 0]     # серебро тем же тоном, чернение ложится только в режиме «чернёное»
                        if (np.cross(v[1] - v[0], v[2] - v[0]) @ n[f]) < 0: v, m, col = v[::-1], m[::-1], col[::-1]
                        if kind == 1: g_ = np.cross(v[1] - v[0], v[2] - v[0]); m = np.repeat(g_[None] / max(np.linalg.norm(g_), 1e-12), 3, 0)
                        nv.append(v); nn.append(m); nc.append(col)
        assert abs(cover / top.area - 1) < .03, f"знак лёг не целиком: {cover / top.area:.2f}"
        k = len(s.V); s.V = np.vstack([s.V, *nv]); s.N = np.vstack([s.N, *nn]); s.C = np.vstack([s.C, *nc]); s.N /= np.maximum(np.linalg.norm(s.N, axis=1), 1e-9)[:, None]
        s.F = np.vstack([np.delete(s.F, near, 0), np.arange(k, len(s.V)).reshape(-1, 3)])


ramp = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SIDES = .75                                                                                       # на боковинах и шинке царапин меньше


def polish(m, band, long=4., reach=.55):
    """Лента гладкая, царапины больше не прячут ступеньки сетки: нормаль и тон усредняются по соседям, вдоль пальца шире, чем поперёк."""
    from scipy.spatial import cKDTree
    F = m.F[band[m.F].all(1)]; q = trimesh.Trimesh(m.V, F, process=False); P, f = trimesh.sample.sample_surface(q, 90000, seed=1)
    w = trimesh.triangles.points_to_barycentric(m.V[F[f]], P); n = (m.N[F[f]] * w[:, :, None]).sum(1); tone = (m.C[F[f], 0] * w).sum(1); k = np.array([1, 1, 1 / long]); at = np.where(band)[0]
    d, i = cKDTree(P * k).query(m.V[at] * k, k=260, workers=4); g = np.exp(-(d / reach) ** 2) * ((n[i] * m.N[at][:, None]).sum(2) > .93); g[g.sum(1) < 1e-6, 0] = 1; g /= g.sum(1)[:, None]
    N = (n[i] * g[:, :, None]).sum(1); m.N[at] = N / np.linalg.norm(N, axis=1)[:, None]; m.C[at, 0] = (tone[i] * g).sum(1)


def calm(name, m):
    """Синий канал у матового листа: 0 все царапины, 1 гладко. Гладкие внутренняя сторона колец и изнанка серёг."""
    V, N = m.V, m.N.copy()
    if name == "slab-earrings":
        back = N[:, 2] < -.9; pin = V[:, 2] < V[back, 2].max() - .02 if back.any() else back; front = V[:, 2].max()
        s = SIDES * (1 - ramp(.5, .95, N[:, 2])); plate = V[:, 2] < np.percentile(V[N[:, 2] > .999, 2], 50) + .02
        s = np.where(plate, s, 0); s[N[:, 2] < -.5] = np.maximum(s, ramp(.5, .9, -N[:, 2]))[N[:, 2] < -.5]
        s = np.where(plate & (N[:, 2] > .5), np.maximum(s, .77 * ramp(-8, 12, V[:, 1])), s)               # на лице царапины редеют от камня к плюсу
        return np.where(V[:, 2] < np.median(V[N[:, 2] < -.999, 2]) - .02, 1, s)
    holes = np.array([q[0] for q in STAMPS[name]])
    if name == "flat-trio":
        s = SIDES * (1 - ramp(.5, .95, np.abs(N[:, 2])))
        for x, y, z in [*((*q[0], q[2]) for q in STAMPS[name]), (1.37, -13.23, -9.3)]:      # у двойного кольца второе отверстие без пробы
            q = np.array([x, y]) - V[:, :2]; r = np.linalg.norm(q, axis=1); inside = (r < 9.3) & (np.abs(V[:, 2] - z) < 3.5); s = np.where(inside, np.maximum(s, ramp(.2, .7, (q * N[:, :2]).sum(1) / np.maximum(r, 1e-6))), s)
        return s
    s = np.zeros(len(V)); own = np.abs(V[:, None, 0] - holes[None, :, 0]).argmin(1); tilt = np.array([np.sin(.12), np.cos(.12), 0])     # flat_set.py поворачивает пару на 0,12
    top = max((tilt, tilt * [-1, 1, 1]), key=lambda t: (N @ t > .9995).sum())
    for i, c in enumerate(holes):
        k = own == i; v, n = V[k], N[k]; h = v @ top; up = n @ top; face = np.percentile(h[up > .9995], 50); q = np.r_[c, 0] - v; q[:, 2] = 0; r = np.linalg.norm(q, axis=1)
        side = SIDES * (1 - ramp(.5, .95, up)); inner = ramp(.15, .6, (q * n).sum(1) / np.maximum(r, 1e-6)); under = ramp(.5, .9, -up) * (h > face - 1.8); e = np.maximum(side, np.maximum(inner * (h < face - .5), under)); e[h > face + .02] = 0; s[k] = e; band = np.zeros(len(V), bool); band[np.where(k)[0]] = (np.abs(n[:, 2]) < .3) & (h < face - 1.45); polish(m, band)     # выше листа только лапки
    return s


# готовые клейма: ось пальца, середина отверстия, радиус, углы от и до, половина ширины. У кафф клеймо на торце, его находим сами
OWN = {"bonbon": (2, (0, -1.65), 7.21, (-130, -30), 1.3), "cuff-trio": None, **{f"spider-eyes-{k}": (1, (0, -.55), 8.61, (-130, -60), 2.6) for k in ("cast", "fur", "hammer", "shell")}}


def lighten(name, m):
    """Клеймо, уже вдавленное в исходной модели: запечённую черноту снимаем, тон как у металла вокруг, а чернение ложится в своём режиме."""
    V, tone = m.V, m.C[:, 0] / 255
    if OWN[name]:
        ax, mid, R, (a0, a1), half = OWN[name]; q = V[:, [i for i in range(3) if i != ax]] - mid; r = np.linalg.norm(q, axis=1); a = np.degrees(np.arctan2(q[:, 1], q[:, 0]))
        zone = (a > a0) & (a < a1) & (np.abs(V[:, ax]) < half) & (r > R - .15) & (r < R + .75)
    else:
        t = trimesh.Trimesh(V, m.F, process=False); n, area = t.face_normals, t.area_faces; key = np.c_[n, (t.triangles_center * n).sum(1)].round(2); u, back = np.unique(key, axis=0, return_inverse=True); size = np.bincount(back.ravel(), area); zone = np.zeros(len(V), bool)
        for i in np.argsort(-size)[:6]:                                                            # торцы: самые большие плоскости
            f = back.ravel() == i; d = u[i][:3] / np.linalg.norm(u[i][:3]); P = V[np.unique(m.F[f])]; c = (P.min(0) + P.max(0)) / 2; h = (V - c) @ d; side = np.linalg.norm(V - c - h[:, None] * d, axis=1); reach = np.linalg.norm(P - c, axis=1).max()
            own = (h < -.03) & (h > -.7) & (side < reach * .8); print("  торец", c.round(1), "мм²", round(size[i], 1), "под ним точек", own.sum()); zone |= own
    from scipy.spatial import cKDTree
    core = zone & (tone < .5); mark = zone & (cKDTree(V[core]).query(V)[0] < .1); near = np.where(~mark & (cKDTree(V[core]).query(V)[0] < 1.5) & (tone > .5))[0]     # тон берём у металла рядом со знаком
    to = tone[near][cKDTree(V[near]).query(V[mark], k=40)[1]].mean(1); m.C[mark, 1] = np.maximum(m.C[mark, 1], 255 * np.clip((to - tone[mark]) / .3, 0, 1)); m.C[mark, 0] = 255 * np.maximum(to, tone[mark])
    print(name, "клеймо посветлело:", mark.sum(), "точек, тон", to.min().round(2), to.max().round(2))


def work(name):
    with tempfile.TemporaryDirectory() as tmp:
        npx = shutil.which("npx"); raw, whole = os.path.join(tmp, "raw.glb"), os.path.join(tmp, "whole.glb")
        subprocess.run([npx, "--yes", "gltfpack", "-i", str(PLAIN / f"{name}.glb"), "-o", raw, "-noq", "-kn", "-km", "-kv"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        src = trimesh.load(raw, process=False); out = trimesh.Scene(); turn = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float) if name in LIES_Z else np.eye(3)     # строки: x, верх, к зрителю
        for node in src.graph.nodes_geometry:
            M, g = src.graph[node]; mesh = src.geometry[g]; kind = mesh.visual.material.name; A = M[:3, :3]; V = mesh.vertices @ A.T + M[:3, 3]; N = mesh.vertex_normals @ np.linalg.inv(A); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
            C = mesh.visual.vertex_attributes.get("color") if hasattr(mesh.visual, "vertex_attributes") else None; F = np.array(mesh.faces)
            if kind == ("stamp" if any(q.visual.material.name == "stamp" for q in src.geometry.values()) else "metal"):
                C = np.asarray(C); C = C if C.max() > 1 else C * 255; C = C / (257 if C.max() > 255 else 1); m = Metal(V @ turn.T, N @ turn.T, C, F)
                if name in ("crystal-rings", "slab-earrings", "flat-trio"): m.C[:, 2] = 255 * calm(name, m)
                if name in OWN: lighten(name, m)
                for (x, y), angle, z, h, up in STAMPS.get(name, ()):
                    a = np.radians(angle); o = np.array([x, y, z]); d = np.array([np.sin(a), -np.cos(a), 0]); at, n = m.hit(o, d); up = np.cross(FRONT, d) if up is None else up; thick = np.linalg.norm(at[1] - at[0]) if len(at) > 1 else 0
                    d = -n[0]; m.engrave(at[0], d, up, digits(h), .2); print(name, "925:", at[0].round(1), "металла под дном, мм", round(thick - .2, 2))
                if name == "crystal-rings":                                                     # плюс снаружи на волне ленты, под листом, посередине ширины
                    for (x, y), *_ in STAMPS[name]:
                        band = (np.abs(m.V[:, 0] - x - 9) < 3) & (np.abs(m.V[:, 1] - y - 4.5) < .6) & (m.N[:, 0] > .5); z = (m.V[band, 2].min() + m.V[band, 2].max()) / 2; at, n = m.hit(np.array([x + 14, y + 4.5, z]), np.array([-1.0, 0, 0])); m.engrave(at[0], -n[0], UP, plus(), .25)
                        print(name, "плюс:", at[0].round(1), "металла под дном", round(np.linalg.norm(at[1] - at[0]) - .25, 2))
                if name == "slab-earrings":
                    import json
                    for x, y, z in json.loads((PLAIN / "slab-earrings.json").read_text()): at, n = m.hit(np.array([x, y, z + 30]), np.array([0, 0, -1.0])); m.engrave(at[0], -FRONT, UP, plus(1.2, .17), .2); print(name, "плюс:", at[0].round(1))
                V, N, C, F = m.V @ turn, m.N @ turn, m.C, m.F
            q = trimesh.Trimesh(V, F, vertex_normals=N, process=False); q.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=kind, metallicFactor=1.0, roughnessFactor=.1))
            if C is not None: C = np.asarray(C, float); C = C * 255 if C.max() <= 1 else C / 257 if C.max() > 256 else C; q.visual.vertex_attributes["color"] = np.clip(C.round(), 0, 255).astype(np.uint8)
            out.add_geometry(q, node_name=kind, geom_name=kind)
        out.export(whole, include_normals=True); subprocess.run([npx, "--yes", "gltfpack", "-i", whole, "-o", str(SITE / f"{name}.glb"), "-cc", "-km", "-kn", "-vn", "12", "-vp", "16", "-vc", "8"], check=True, stdout=subprocess.DEVNULL)
    print(name, os.path.getsize(PLAIN / f"{name}.glb") // 1024, "->", os.path.getsize(SITE / f"{name}.glb") // 1024, "КБ", flush=True)


if __name__ == "__main__":
    for item in sys.argv[1:] or [*STAMPS, *OWN, "slab-earrings"]: work(item)
