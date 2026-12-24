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
    "bonbon": ("Итог 05052026.3dm", {"metal": [3], "gem": [0], "enamel": [1]}, -90),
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


def polish(g, tol=0.13, reach=1.25, soft=0.2, bevel=0.45):
    """Каффа с камнями намеренно мятая, но сетка в файле рваная: на зеркале видны изломы треугольников.
    Вмятины крупнее soft мм оставляем, изломы мельче убираем. Скругление торцов bevel мм строим заново."""
    V = np.array([(p.X, p.Y, p.Z) for p in g.Vertices])
    F = np.array([t for i in range(g.Faces.Count) for a in [g.Faces[i]]
                  for t in ([(a[0], a[1], a[2])] + ([(a[0], a[2], a[3])] if a[2] != a[3] else []))])
    m = trimesh.Trimesh(V, F, process=True); m.merge_vertices()
    V, F = np.array(m.vertices), np.array(m.faces)
    cx, cy, cz, ring = 35.625, 0.677, 0.0, 8.65  # окружность осевой, подобрана по сетке

    def basis(X):
        x, y = X[:, 0] - cx, X[:, 1] - cy
        out = np.hypot(x, y) - ring
        a = (np.mod(np.arctan2(y, x), 2 * np.pi) - np.pi)  # по длине каффы
        b = np.arctan2(X[:, 2] - cz, out)                  # вокруг сечения
        A = [f(k * a) for k in range(6) for f in ((np.cos, np.sin) if k else (np.cos,))]
        B = [f(k * b) for k in range(5) for f in ((np.cos, np.sin) if k else (np.cos,))]
        return np.stack([p * q for p in A for q in B], 1), np.hypot(out, X[:, 2] - cz)

    # точки равномерно по площади, выбросы (крапаны, гнёзда, торцы) теряют вес
    P, fi = trimesh.sample.sample_surface(m, 60000, seed=1)
    M, t = basis(P)
    ref = np.full(len(P), 2.56); k = np.zeros(M.shape[1])
    for step in range(40):
        lim = max(0.5 * 0.88 ** step, 0.05)
        w = np.clip(1 - ((t - ref) / lim) ** 2, 0, None) ** 2
        k = np.linalg.solve((M * w[:, None]).T @ M + np.eye(len(k)) * 1e-2, (M * w[:, None]).T @ t)
        ref = M @ k

    # мятость = отклонение от трубки. Раскладываем его на развёртку (a, b) и размываем только мелочь
    from scipy.ndimage import gaussian_filter, map_coordinates
    na, nb, cell = 1088, 320, 0.05  # клетка около 0,05 мм

    def spot(X):
        a = np.mod(np.arctan2(X[:, 1] - cy, X[:, 0] - cx), 2 * np.pi) / (2 * np.pi) * na
        b = np.mod(np.arctan2(X[:, 2] - cz, np.hypot(X[:, 0] - cx, X[:, 1] - cy) - ring), 2 * np.pi) / (2 * np.pi) * nb
        return a, b

    P, fi = trimesh.sample.sample_surface(m, 1500000, seed=2)
    M, t = basis(P); rest = t - M @ k
    n = P - np.c_[cx + ring * np.cos(q := np.arctan2(P[:, 1] - cy, P[:, 0] - cx)), cy + ring * np.sin(q), np.full(len(P), cz)]
    lies = (m.face_normals[fi] * n).sum(1) / np.linalg.norm(n, axis=1) > 0.8
    ok = lies & (np.abs(rest) < 0.2)  # крапаны, гнёзда и торцы в расчёт не идут
    a, b = (x[ok].astype(int) for x in spot(P))
    hits, total = np.zeros((na, nb)), np.zeros((na, nb))
    np.add.at(hits, (a, b), 1); np.add.at(total, (a, b), rest[ok])
    blur = lambda x, s: gaussian_filter(x, s / cell, mode="wrap")
    dent = blur(total, 4 * soft) / (blur(hits, 4 * soft) + 1e-3)
    w = blur(hits, soft); full = np.clip(w / (0.2 * np.median(hits[hits > 0])), 0, 1)
    dent = dent * (1 - full) + full * blur(total, soft) / np.maximum(w, 1e-6)
    dent = blur(dent, soft / 2)
    print("вмятины, мм", np.quantile(dent, [0, .05, .95, 1]).round(3))

    def off(X):
        M, t = basis(X)
        a, b = spot(X)
        return t - M @ k - map_coordinates(dent, [a - 0.5, b - 0.5], order=3, mode="grid-wrap")

    def slope(X, h=1e-3):
        n = np.stack([(off(X + e) - off(X - e)) for e in np.eye(3) * h], 1)
        return n / np.linalg.norm(n, axis=1)[:, None]

    d, n = off(V), slope(V)
    fn, mid = m.face_normals, m.triangles_center
    flat = (fn * n[F].mean(1)).sum(1)
    # рядом с камнем оставляем крапаны и гнездо, вдали от камней всё лежит на трубке, кроме торцов
    S = seats(V, F)
    q = mid[:, None] - S[None, :, :3]; along = (q * S[None, :, 3:]).sum(2)
    near = (np.sqrt(np.clip((q ** 2).sum(2) - along ** 2, 0, None)) + 9 * (np.abs(along) > 2)).min(1) < reach
    small = np.abs(d[F]).max(1)
    face = np.where(near, (small < tol) & (flat > 0.8), (small < 0.45) & (flat > 0.45))
    # торцы: ровная плоскость, ребро — точное пересечение плоскости с трубкой
    caps, taken = [], np.zeros(len(F), bool)
    for i in np.argsort(-m.area_faces * (~near & (np.abs(flat) < 0.3)))[:4000]:
        if len(caps) == 2:
            break
        if taken[i] or near[i] or abs(flat[i]) > 0.3:
            continue
        e = fn[i]; w = mid[i] @ e
        on = (fn @ e > 0.95) & (np.abs(mid @ e - w) < 0.12) & (np.linalg.norm(mid - mid[i], axis=1) < 6)
        if m.area_faces[on].sum() < 6:
            continue
        for _ in range(5):  # плоскость — по всей площадке, а не по первому треугольнику
            e = (fn[on] * m.area_faces[on][:, None]).sum(0); e /= np.linalg.norm(e)
            w = np.median(np.repeat(mid[on] @ e, np.maximum(1, (m.area_faces[on] * 500).astype(int))))
            on = (fn @ e > 0.97) & (np.abs(mid @ e - w) < 0.06) & (np.linalg.norm(mid - mid[i], axis=1) < 6)
        print("торец", round(m.area_faces[on].sum(), 1), "мм², разброс", np.abs(mid[on] @ e - w).max().round(3))
        taken |= on; caps.append((e, w, on))
    face &= ~taken
    body = np.zeros(len(V), bool); body[F[face]] = True
    print("гладкая трубка: тело", round(m.area_faces[face].sum() / m.area, 2), "торцов", len(caps), "сдвиг, мм", np.quantile(np.abs(d[body]), [.5, .9, 1]).round(3))
    V = V - n * (d * body)[:, None]
    now = trimesh.Trimesh(V, F, process=False)
    turned = ~near & ~face & ~taken & (np.abs(off(V)[F]).max(1) < 1e-2) & ((now.face_normals * slope(V)[F].mean(1)).sum(1) > 0.45)
    face |= turned
    BV, BF = V, F[face]
    mid = V[F].mean(1); extra, drop = [], np.zeros(len(F), bool)
    turn = np.linspace(0, 2 * np.pi, 160, endpoint=False)[:, None]
    i = np.arange(160); j = np.roll(i, -1)
    for e, w, on in caps:
        o = V[np.unique(F[on])].mean(0); o -= e * (o @ e - w)
        u = np.cross(e, [0, 0, 1.0]); u /= np.linalg.norm(u); v = np.cross(e, u)
        # тело режем плоскостью там, где начинается скругление
        here = np.linalg.norm(BV[BF].mean(1) - o, axis=1) < 4.5
        A, a = trimesh.intersections.slice_faces_plane(BV, BF[here], -e, o - e * bevel)[:2]
        BV, BF = np.vstack([BV, A]), np.vstack([BF[~here], a + len(BV)])
        # поясок и скругление: s — отступ от торца, h — насколько ниже поверхности тела
        rows, tilt = [], []
        for s, h, c in [(bevel + 0.15, 0, 0)] + [(bevel * (1 - np.sin(f)), bevel * (1 - np.cos(f)), f) for f in np.linspace(0, np.pi / 2, 13)]:
            R = o + 2.5 * (u * np.cos(turn) + v * np.sin(turn)) - e * s
            for _ in range(12):
                R -= slope(R) * off(R)[:, None]; R -= np.outer(R @ e - w + s, e)
            q = slope(R); q -= np.outer(q @ e, e); q /= np.linalg.norm(q, axis=1)[:, None]
            rows.append(R - q * h); tilt.append(q * np.cos(c) + e * np.sin(c))
        belt = np.vstack([np.vstack([np.c_[i + x, i + x + 160, j + x], np.c_[j + x, i + x + 160, j + x + 160]]) for x in range(0, 160 * (len(rows) - 1), 160)])
        extra.append((np.vstack(rows), np.vstack(tilt), belt))
        rim = rows[-1]; o = rim.mean(0); flush = np.linalg.norm(rim - o, axis=1).min()
        r_ = mid - o; deep = -(r_ @ e); r_ = np.linalg.norm(r_ + np.outer(deep, e), axis=1)
        close = ~face & ~near & (np.linalg.norm(mid - o, axis=1) < 4)
        if (close & (deep > 0.15) & (r_ < 1.8)).sum() < 50:  # торец без клейма — ровный диск
            drop |= close & (deep < bevel + 0.2)
            extra.append((np.vstack([rim, o]), np.tile(e, (161, 1)), np.c_[i, j, i * 0 + 160]))
        else:  # вокруг клейма — ровное кольцо чуть выше торца
            drop |= close & ~on & (deep < bevel + 0.2) & (r_ > 0.9 * flush)
            z = np.unique(F[on]); q = V[z] - o; q -= np.outer(q @ e, e)
            far = np.linalg.norm(q, axis=1)[:, None]
            V[z] = o + q * np.minimum(1, 0.9 * flush / np.maximum(far, 1e-9))  # край плоскости прячем под кольцо
            extra.append((np.vstack([rim, o + (rim - o) / np.linalg.norm(rim - o, axis=1)[:, None] * 0.8 * flush]) + e * 0.006, np.tile(e, (320, 1)), np.vstack([np.c_[i, j, i + 160], np.c_[j, j + 160, i + 160]])))
    parts = [(BV, slope(BV), BF), crease_normals(trimesh.Trimesh(V, F[~face & ~drop], process=False)), *extra]
    out, count = [], 0
    for a, b, f in parts:
        turn = (np.cross(a[f[:, 1]] - a[f[:, 0]], a[f[:, 2]] - a[f[:, 0]]) * b[f[:, 0]]).sum(1) < 0
        f = np.where(turn[:, None], f[:, ::-1], f) if len(a) < 5000 else f
        out.append((a, b, f + count)); count += len(a)
    return tuple(np.vstack(x) for x in zip(*out))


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


def trio(tilt=9, gap=0.25, coat=0.12):
    """Три каффы вместе, как набор Cuff Trio у Copine: разрезы в одну сторону, соседние наклонены на tilt градусов.
    Возвращает части модели и места камней. Тонкая каффа — под эмалью, слой coat мм поверх металла."""
    from scipy.spatial import cKDTree
    got = []
    for name in ("cuff-slim", "cuff-bold", "cuff-pave"):
        f, groups, _ = PIECES[name]
        g = list(r.File3dm.Read(SRC + f).Objects)[groups["metal"][0]].Geometry
        V, N, F = (polish if name == "cuff-pave" else brep)(g)
        S = seats(*(lambda m: (np.array(m[0]), m[2]))(brep(g))) if name == "cuff-pave" else np.zeros((0, 6))
        P = trimesh.sample.sample_surface(trimesh.Trimesh(V, F, process=False), 60000, seed=3)[0]
        x = np.linalg.lstsq(np.c_[2 * P[:, :2], np.ones(len(P))], (P[:, :2] ** 2).sum(1), rcond=None)[0]
        o = np.array([x[0], x[1], (V[:, 2].min() + V[:, 2].max()) / 2])  # центр кольца
        a = np.sort(np.arctan2(P[:, 1] - o[1], P[:, 0] - o[0])); d = np.diff(np.r_[a, a[0] + 2 * np.pi]); k = d.argmax()
        got.append((V, N, F, S, P, o, a[k] + d[k] / 2))
        print(name, "разрез", np.degrees(d[k]).round(), "град, направление", np.degrees(a[k] + d[k] / 2).round())
    put, below = [], None
    for (V, N, F, S, P, o, open_), t in zip(got, (-tilt, 0, tilt)):
        c, s = np.cos(-np.pi / 2 - open_), np.sin(-np.pi / 2 - open_)
        a, b = np.cos(np.radians(t)), np.sin(np.radians(t))
        R = np.array([[1, 0, 0], [0, a, -b], [0, b, a]]) @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])  # разрез вниз, затем наклон
        X, up = (P - o) @ R.T, 0.0
        if below is not None:  # поднимаем, пока зазор до соседней не станет gap
            tree = cKDTree(below)
            hits = lambda z: np.isfinite(tree.query(X[::3] + [0, 0, z], distance_upper_bound=gap)[0]).any()
            lo = max(z for z in np.arange(2, 14, 0.5) if hits(z)); hi = lo + 0.5
            for _ in range(12):
                up = (lo + hi) / 2
                lo, hi = (up, hi) if hits(up) else (lo, up)
        X = X + [0, 0, up]; below = X
        q = S.copy(); q[:, :3] = (S[:, :3] - o) @ R.T + [0, 0, up]; q[:, 3:] = S[:, 3:] @ R.T
        put.append(((V - o) @ R.T + [0, 0, up], N @ R.T, F, q)); print("подъём", round(up, 2))
    n = np.cumsum([0] + [len(p[0]) for p in put])
    metal = [np.vstack([p[0] for p in put]), np.vstack([p[1] for p in put]), np.vstack([p[2] + k for p, k in zip(put, n)])]
    V, N, F = put[0][:3]
    return {"metal": metal, "enamel": [V + N * coat, N.copy(), F.copy()]}, put[2][3]


names = sys.argv[1:] or [*PIECES, "cuff-trio"]
if "sizes" in names:
    names = [n for n in names if n != "sizes"] + [f"size-{k}" for k in range(6)]

for name in names:
    f, groups, rx = PIECES.get(name, ("", {}, 0 if name == "cuff-trio" else -90))
    stl = f.endswith(".stl")
    objs = [] if stl or not f else list(r.File3dm.Read(SRC + f).Objects)
    placed = None
    if name == "cuff-trio":
        parts, placed = trio()
    else:
        parts = {} if f else sized(int(name[-1]))
    for mat, ids in groups.items():
        if mat == "chain":
            parts[mat] = list(chain())
            continue
        if ids == "seats":  # один камень в начале координат, места остальных уходят в .json
            continue
        VV, NN, FF, n = [], [], [], 0
        for i in ids:
            V, N, F = crease_normals(trimesh.load(SRC + f)) if stl else (polish if name == "cuff-pave" else brep)(objs[i].Geometry)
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
    if groups.get("gem") == "seats" or placed is not None:
        S = seats(*(lambda m: (np.array(m[0]), m[2]))(brep(objs[7].Geometry))) if placed is None else placed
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
