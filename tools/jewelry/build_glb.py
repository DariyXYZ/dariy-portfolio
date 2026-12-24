"""Rhino .3dm -> GLB для просмотрщика /jewelry.

Берёт рендер-сетки Rhino (с родными нормалями), делит на материалы metal / gem / enamel,
запекает затенение в цвет вершин. Запуск: python build_glb.py [имя ...]
Модель должна быть хоть раз показана в Rhino в режиме Shaded или Rendered: иначе сеток в файле нет.
"""
import json, os, sys, numpy as np, rhino3dm as r, trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals

# Папки с исходными .3dm и для готовых .glb: переменные окружения JEWELRY_SRC и JEWELRY_OUT.
SRC = os.path.join(os.environ.get("JEWELRY_SRC", os.path.expanduser("~/Downloads")), "")
OUT = os.path.join(os.environ.get("JEWELRY_OUT", "."), "")
SIZES = ("ring - size chart 2.3dm", [94, 126, 142, 156, 173, 35])  # печатка, размеры 45–58: python build_glb.py sizes
# имя: файл, {материал: номера объектов}, поворот в градусах вокруг X (модель лицом к +Z)
PIECES = {
    "signet": ("ring - no logo - 14.4.3dm", {"metal": [25], "gem": [0], "enamel": [4]}, -90),
    "bonbon": ("Правки 10 06 2026.3dm", {"metal": [348], "gem": [350], "enamel": [351]}, -90),
    "pendant": ("pendant - final.3dm", {"metal": [58, 56, 60, 61, 62, 63], "gem": [50], "enamel": [59]}, 0),
    "choker": ("pendant - final.3dm", {"metal": [55, 58, 56, 60, 61, 62, 63], "gem": [50], "enamel": [59]}, 0),
    "rave-pendant": ("kchnrave - итог.stl", {"metal": [0], "chain": "loop"}, 0),
    "cuff-slim": ("cuffs - 19.05.3dm", {"metal": [8]}, 0),
    "cuff-bold": ("Итог 24.03.3dm", {"metal": [5]}, 0),
    "cuff-pave": ("Итог 24.03.3dm", {"metal": [7], "gem": "seats"}, 0),
    "studs": ("studs - final.3dm", {"metal": [7, 9, 10, 11, 12], "gem": [8], "enamel": [13]}, 0),
}


def crease_normals(m, crease=35):
    """Сглаживаем нормали, рёбра круче crease оставляем острыми."""
    m.merge_vertices()
    m = trimesh.graph.smooth_shade(m, angle=np.radians(crease))
    return np.array(m.vertices), np.array(m.vertex_normals), np.array(m.faces)


def smooth(g):
    V = np.array([(p.X, p.Y, p.Z) for p in g.Vertices])
    F = []
    for i in range(g.Faces.Count):
        a = g.Faces[i]
        F.append((a[0], a[1], a[2]))
        if a[2] != a[3]:
            F.append((a[0], a[2], a[3]))
    return crease_normals(trimesh.Trimesh(V, F, process=True))


def brep(g):
    if isinstance(g, r.Mesh):
        return smooth(g)
    V, N, F, n = [], [], [], 0
    for k in range(len(g.Faces)):
        m = g.Faces[k].GetMesh(r.MeshType.Any)
        if m is None:
            continue
        V += [(p.X, p.Y, p.Z) for p in m.Vertices]
        N += [(m.Normals[i].X, m.Normals[i].Y, m.Normals[i].Z) for i in range(len(m.Vertices))]
        for i in range(m.Faces.Count):
            a = m.Faces[i]
            F.append((a[0] + n, a[1] + n, a[2] + n))
            if a[2] != a[3]:
                F.append((a[0] + n, a[2] + n, a[3] + n))
        n = len(V)
    return np.array(V), np.array(N), np.array(F)


def ao(V, N, scene, size, rays=96, near=None):
    """Доля закрытого неба над точкой. С near — ещё и впадины: преграды ближе near мм."""
    rng = np.random.default_rng(1)
    d = rng.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1)[:, None]
    hit = np.zeros(len(V)); pit = np.zeros(len(V)); w = np.zeros(len(V))
    A, FN = scene.triangles[:, 0], scene.face_normals
    for v in d:
        c = N @ v; s = c > 0.02
        o = V[s] + N[s] * size * 1.5e-3
        i = scene.ray.intersects_first(o, np.repeat(v[None], len(o), 0))
        h = i >= 0
        hit[s] += h * c[s]; w[s] += c[s]
        if near:
            q = FN[i] @ v
            t = ((A[i] - o) * FN[i]).sum(1) / np.where(np.abs(q) < 1e-9, 1e-9, q)
            pit[s] += (h & (t < near)) * c[s]
    w = np.maximum(w, 1e-6)
    return (1 - hit / w, pit / w) if near else 1 - hit / w


def chain(lug=(12.5, 17.06), wire=0.4, bend=0.95, half=1.3):
    """Якорная цепь-петля через два ушка подвески. В исходном файле цепи нет, эта построена кодом."""
    x, y = lug
    t = np.linspace(0, 1, 2000)[:, None]
    P = [np.array(p, float) for p in ((-x, y), (-x - 17, y + 42), (-x - 16, y + 88), (0, y + 92))]
    left = (1 - t) ** 3 * P[0] + 3 * (1 - t) ** 2 * t * P[1] + 3 * (1 - t) * t ** 2 * P[2] + t ** 3 * P[3]
    path = np.vstack([left, (left * [-1, 1])[::-1][1:]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    first = half + bend + 0.1
    pitch = 2 * (half + bend) - 2 * wire
    n = int(round((s[-1] - 2 * first) / pitch)); n += n % 2  # чётное число шагов: оба крайних звена стоят одинаково
    at = np.linspace(first, s[-1] - first, n + 1)
    # осевая звена: стадион
    u = np.linspace(-np.pi / 2, np.pi / 2, 11)
    arc = np.c_[bend * np.sin(u), half + bend * np.cos(u)]
    ring = np.vstack([arc, -arc])
    m, k = len(ring), 12
    tan = np.roll(ring, -1, 0) - np.roll(ring, 1, 0); tan /= np.linalg.norm(tan, axis=1)[:, None]
    out = np.c_[-tan[:, 1], tan[:, 0]]
    th = np.linspace(0, 2 * np.pi, k, endpoint=False)
    nrm = np.stack([out[:, None, 0] * np.cos(th), out[:, None, 1] * np.cos(th), np.broadcast_to(np.sin(th), (m, k))], -1)
    pos = np.dstack([np.repeat(ring[:, None], k, 1), np.zeros((m, k))]) + wire * nrm
    I = np.arange(m * k).reshape(m, k); J = np.roll(I, -1, 0)
    quad = np.stack([I, J, np.roll(J, -1, 1), np.roll(I, -1, 1)], -1).reshape(-1, 4)
    tri = np.vstack([quad[:, [0, 1, 2]], quad[:, [0, 2, 3]]])
    p, q = pos.reshape(-1, 3), nrm.reshape(-1, 3)
    if (np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]) * q[tri[:, 0]]).sum() < 0:
        tri = tri[:, ::-1]
    VV, NN, FF = [], [], []
    for i, d in enumerate(at):
        c = np.array([np.interp(d, s, path[:, 0]), np.interp(d, s, path[:, 1]), 0])
        e = np.array([np.interp(d + 1, s, path[:, 0]), np.interp(d + 1, s, path[:, 1]), 0]) - \
            np.array([np.interp(d - 1, s, path[:, 0]), np.interp(d - 1, s, path[:, 1]), 0])
        e /= np.linalg.norm(e); side = np.array([e[1], -e[0], 0]); z = np.array([0, 0, 1.0])
        M = np.stack([z, e, -side] if i % 2 == 0 else [side, e, z])  # строки: оси звена в мире
        VV.append(p @ M + c); NN.append(q @ M); FF.append(tri + i * len(p))
    return np.vstack(VV), np.vstack(NN), np.vstack(FF)

def brilliant(d):
    """Круглая бриллиантовая огранка, 57 граней, диаметр d. Рундист в z = 0, площадка смотрит в +Z."""
    from scipy.spatial import HalfspaceIntersection
    h, top, P = 0.02, 0.02 + 0.43 * np.tan(np.radians(34.5)), []
    def ring(n, shift, angle, rad, z, side):
        for k in range(n):
            f, t = 2 * np.pi * (k + shift) / n, np.radians(angle)
            q = np.array([np.sin(t) * np.cos(f), np.sin(t) * np.sin(f), side * np.cos(t)])
            P.append([*q, -(np.sin(t) * rad + abs(z) * np.cos(t))])
    P.append([0, 0, 1, -top])           # площадка
    ring(8, 0, 34.5, 1, h, 1)           # главные грани короны
    ring(16, 0.5, 38.5, 1, h, 1)        # верхние клинья
    ring(8, 0.5, 21, 0.58, top, 1)      # звезда
    ring(8, 0, 40.75, 1, h, -1)         # павильон
    ring(16, 0.5, 41.8, 1, h, -1)       # нижние клинья
    ring(16, 0.5, 90, 1, 0, 1)          # рундист
    P = np.array(P)
    pts = np.unique(HalfspaceIntersection(P, np.zeros(3)).intersections.round(9), axis=0)
    V, N, F = [], [], []
    for *q, w in P:
        q = np.array(q); f = pts[np.abs(pts @ q + w) < 1e-6]
        if len(f) < 3:
            continue
        c = f.mean(0); u = f[0] - c; u /= np.linalg.norm(u); v = np.cross(q, u)
        f = f[np.argsort(np.arctan2((f - c) @ v, (f - c) @ u))]
        n = sum(map(len, V)); V.append(f); N.append(np.repeat(q[None], len(f), 0))
        F += [(n, n + i, n + i + 1) for i in range(1, len(f) - 1)]
    return np.vstack(V) * d / 2, np.vstack(N), np.array(F)


def seats(V, F, r_hole=0.343, up=0.813):
    """Гнёзда под камни 1,5 мм: ищем круглое дно отверстия, от него up мм по оси до рундиста."""
    m = trimesh.Trimesh(V, F, process=True)
    out = []
    for f, n in zip(m.facets, m.facets_normal):
        p = m.vertices[np.unique(m.faces[f])]
        if len(p) < 12:
            continue
        u = np.cross(n, [0.3, 0.5, 0.8]); u /= np.linalg.norm(u); v = np.cross(n, u)
        A = np.c_[p @ u, p @ v]; o = A.mean(0); q = A - o
        x = np.linalg.lstsq(np.c_[2 * q, np.ones(len(q))], (q ** 2).sum(1), rcond=None)[0]
        rad = np.sqrt(max(x[2] + x[0] ** 2 + x[1] ** 2, 0))
        on = np.abs(np.linalg.norm(q - x[:2], axis=1) - r_hole) < 0.012
        if abs(rad - r_hole) > 0.012 or on.mean() < 0.8:
            continue
        c = u * (o[0] + x[0]) + v * (o[1] + x[1]) + n * (p @ n).mean()
        out.append(np.r_[c + n * up, n])
    return np.array(out)


def sized(k):
    """Печатка размера k: металл из размерной сетки, камень из signet, эмаль — слой 0,2 мм поверх металла."""
    V, N, F = brep(list(r.File3dm.Read(SRC + SIZES[0]).Objects)[SIZES[1][k]].Geometry)
    ref = list(r.File3dm.Read(SRC + PIECES["signet"][0]).Objects)
    gem, body = brep(ref[0].Geometry), brep(ref[25].Geometry)[0]
    seat = lambda P: np.array([(P[:, 0].min() + P[:, 0].max()) / 2, 0, P[:, 2].max()])
    at = seat(V)
    EV, EN, EF = crease_normals(trimesh.Trimesh(V, F, process=True), 60)
    for _ in range(4):  # у площадки сетку мельчим, чтобы край эмали вокруг камня был ровным
        T = EV[EF]
        c = np.linalg.norm((T.mean(1) - at) / [4.7, 3.7, 1.2], axis=1)
        edge = np.linalg.norm(T - np.roll(T, 1, 1), axis=2).max(1)
        near = np.where((c < 1.35) & (edge > 0.08))[0]
        if not len(near):
            break
        EV, EF, more = trimesh.remesh.subdivide(EV, EF, face_index=near, vertex_attributes={"n": EN})
        EN = more["n"] / np.linalg.norm(more["n"], axis=1)[:, None]
    d = (EV - at) / [4.55, 3.55, 1]
    inside = (np.hypot(d[:, 0], d[:, 1]) < 1) & (d[:, 2] > -1.2)
    EV = EV + EN * np.where(inside, -0.15, 0.19)[:, None]
    return {"metal": [V, N, F], "gem": [gem[0] - seat(body) + at, gem[1], gem[2]], "enamel": [EV, EN, EF]}


names = sys.argv[1:] or list(PIECES)
if "sizes" in names:
    names = [n for n in names if n != "sizes"] + [f"size-{k}" for k in range(6)]

for name in names:
    f, groups, rx = PIECES.get(name, ("", {}, -90))
    stl = f.endswith(".stl")
    objs = [] if stl or not f else list(r.File3dm.Read(SRC + f).Objects)
    parts = {} if f else sized(int(name[-1]))
    for mat, ids in groups.items():
        if mat == "chain":
            parts[mat] = list(chain())
            continue
        if ids == "seats":  # один камень в начале координат, места остальных уходят в .json
            continue
        VV, NN, FF, n = [], [], [], 0
        for i in ids:
            V, N, F = crease_normals(trimesh.load(SRC + f)) if stl else brep(objs[i].Geometry)
            VV.append(V); NN.append(N); FF.append(F + n); n += len(V)
        parts[mat] = [np.vstack(VV), np.vstack(NN), np.vstack(FF)]
    solid = trimesh.util.concatenate([trimesh.Trimesh(V, F, process=False) for k, (V, N, F) in parts.items() if k not in ("gem", "enamel")])
    if "enamel" in parts:
        V, N, F = parts["enamel"]
        coated = trimesh.util.concatenate([solid, trimesh.Trimesh(V, F, process=False)])
        # Слой эмали в файлах бывает вывернут: верна та сторона, с которой он открыт свету.
        size = np.linalg.norm(np.ptp(V, axis=0))
        if ao(V, -N, coated, size, 24).mean() > ao(V, N, coated, size, 24).mean():
            print(name, "эмаль вывернута, исправляю")
            N, F = -N, F[:, ::-1]
        n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        bad = (n * N[F[:, 0]]).sum(1) < 0  # обход треугольника должен совпадать с нормалью
        F[bad] = F[bad][:, ::-1]
        parts["enamel"] = [V, N, F]
    allv = np.vstack([p[0] for k, p in parts.items() if k != "chain"])  # центр вращения — изделие, а не цепь
    lo, hi = allv.min(0), allv.max(0); c = (lo + hi) / 2; size = np.linalg.norm(hi - lo)
    if name in ("choker",): size = 25
    if groups.get("gem") == "seats":
        S = seats(*[parts["metal"][i] for i in (0, 2)])
        S[:, :3] -= c
        json.dump(S.round(4).tolist(), open(OUT + name + ".json", "w"))
        gap = np.linalg.norm(S[:, None, :3] - S[None, :, :3], axis=2) + np.eye(len(S)) * 9
        print(name, "камней", len(S), "ближайшие центры, мм", gap.min().round(2))
        V, N, F = brilliant(1.48)
        parts["gem"] = [V + c, N, F]
    a = np.radians(rx); R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    sc = trimesh.Scene()
    for mat, (V, N, F) in parts.items():
        m = trimesh.Trimesh((V - c) @ R.T, F, vertex_normals=N @ R.T, process=False)
        if mat != "gem":
            light, pit = ao(V, N, coated if mat == "enamel" else solid, size, near=size * 0.04)
            k, g = ((np.clip(x, 0, 1) * 255).astype(np.uint8) for x in (light, pit))
            col = np.c_[k, g, k * 0, np.full(len(k), 255)].astype(np.uint8)  # R — затенение, G — впадины
            m.visual = TextureVisuals(material=PBRMaterial(name=mat, metallicFactor=1.0, roughnessFactor=0.1))
            m.visual.vertex_attributes["color"] = col
        else:
            m.visual = TextureVisuals(material=PBRMaterial(name=mat))
        sc.add_geometry(m, node_name=mat, geom_name=mat)
    sc.export(OUT + name + ".glb", include_normals=True)
    print(name, (hi - lo).round(1), {k: len(p[2]) for k, p in parts.items()}, flush=True)
