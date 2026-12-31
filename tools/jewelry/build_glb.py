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
SIZES = ("ring - size chart 2.3dm", [126, 126, 142, 156, 173, 35])  # гладкая печатка, размеры 45–58: python build_glb.py sizes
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
        for s, h, c in [(bevel + 0.06, 0.01, 0)] + [(bevel * (1 - np.sin(f)), bevel * (1 - np.cos(f)), f) for f in np.linspace(0, np.pi / 2, 13)]:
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
    rest = ~face & ~drop
    ends = rest & np.any([(np.abs(mid @ e - w) < 0.6) & (np.linalg.norm(mid - e * w - (V[np.unique(F[on])].mean(0) - e * (V[np.unique(F[on])].mean(0) @ e)), axis=1) < 3) for e, w, on in caps], axis=0)
    some = lambda x: crease_normals(trimesh.Trimesh(V, F[x], process=False))
    return join([(BV, slope(BV), BF), some(rest & ~ends)]), join([some(ends), join(extra, turn=True)])


def tidy(V, N, F):
    """Убирает вершины, на которые не ссылается ни один треугольник."""
    used, F = np.unique(F, return_inverse=True)
    return [V[used], N[used], F.reshape(-1, 3)]


def join(parts, turn=False):
    """Склеивает части (вершины, нормали, треугольники). turn — развернуть треугольники по нормалям."""
    out, count = [], 0
    for a, b, f in parts:
        if turn:
            back = (np.cross(a[f[:, 1]] - a[f[:, 0]], a[f[:, 2]] - a[f[:, 0]]) * b[f[:, 0]]).sum(1) < 0
            f = np.where(back[:, None], f[:, ::-1], f)
        out.append((a, b, f + count)); count += len(a)
    return tuple(np.vstack(x) for x in zip(*out))


def split(V, N, F, pick):
    """Делит пополам рёбра, которые выбрал pick(пары вершин), без щелей: общее ребро соседи делят одинаково."""
    E = np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1)
    E, back = np.unique(E, axis=0, return_inverse=True)
    back = back.reshape(3, -1).T
    mark = pick(E)
    at = np.unique(V.round(5), axis=0, return_inverse=True)[1].ravel()  # на острых рёбрах вершины двойные
    twin = np.unique(np.sort(at[E], axis=1), axis=0, return_inverse=True)[1].ravel()
    mark = np.bincount(twin, mark)[twin] > 0
    new = np.full(len(E), -1); new[mark] = len(V) + np.arange(mark.sum())
    A, B = E[mark].T
    n = N[A] + N[B]; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    M = new[back]; cut = (M >= 0).sum(1); out = [F[cut == 0]]
    for k in range(3):  # поворачиваем треугольник так, чтобы целое (или единственное делёное) ребро было первым
        f, m = np.roll(F, -k, 1), np.roll(M, -k, 1)
        a, b, c = f.T; x, y, z = m.T
        one = (cut == 1) & (x >= 0)
        out += [np.c_[a, x, c][one], np.c_[x, b, c][one]]
        two = (cut == 2) & (x < 0)
        out += [np.c_[y, c, z][two], np.c_[a, b, y][two], np.c_[a, y, z][two]]
    a, b, c = F[cut == 3].T; x, y, z = M[cut == 3].T
    out += [np.c_[a, x, z], np.c_[x, b, y], np.c_[z, y, c], np.c_[x, y, z]]
    return np.vstack([V, (V[A] + V[B]) / 2]), np.vstack([N, n]), np.vstack(out).astype(int)


def outline(V, N, F, g, tol=0.002):
    """Сетка Rhino рубит мелкие контуры на отрезки. Сажаем границы граней на точные кривые из файла."""
    from scipy.spatial import cKDTree
    P = []
    for e in g.Edges:
        t = np.linspace(e.Domain.T0, e.Domain.T1, 1500)
        P += [(q.X, q.Y, q.Z) for q in map(e.PointAt, t)]
    P = np.array(P); tree = cKDTree(P)
    for _ in range(4):
        E, n = np.unique(np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1), axis=0, return_counts=True)
        rim = {tuple(e) for e in E[n == 1]}
        def pick(E):
            far = tree.query((V[E[:, 0]] + V[E[:, 1]]) / 2)[0]
            size = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
            edge = np.array([tuple(e) in rim for e in E])
            return edge & (far > tol) & (far < 0.2 * size) & (size > 0.03)
        k = len(V); V, N, F = split(V, N, F, pick)
        if len(V) == k:
            break
        # на кривую переносим только середины граничных рёбер
        E, n = np.unique(np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1), axis=0, return_counts=True)
        new = np.unique(E[n == 1]); new = new[new >= k]
        d, i = tree.query(V[new]); ok = d < 0.1
        V[new[ok]] = P[i[ok]]
    return V, N, F


def flats(V, N, F, scene, size, near, bend=1.5, least=0.05):
    """Плоские грани (торцы, дно клейма): одна нормаль и один тон на всю грань, поэтому отражение ровное, без вееров.
    Остальное — затенение по вершинам. Возвращает сетку и (затенение, впадины)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, at = np.unique(V.round(4), axis=0, return_inverse=True)
    G = at.ravel()[F]
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    area = np.linalg.norm(n, axis=1) / 2; n /= np.maximum(2 * area, 1e-12)[:, None]
    E = np.sort(np.vstack([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]), axis=1); own = np.tile(np.arange(len(F)), 3)
    order = np.lexsort(E.T); E, own = E[order], own[order]
    same = (E[1:] == E[:-1]).all(1); i, j = own[:-1][same], own[1:][same]
    # растим грань от самых больших треугольников: сравниваем с нормалью и плоскостью грани, а не соседа
    link = coo_matrix((np.ones(2 * len(i)), (np.r_[i, j], np.r_[j, i])), shape=(len(F),) * 2).tocsr()
    c = V[F].mean(1); part = np.full(len(F), -1); level = []
    limit = np.cos(np.radians(bend))
    pure = ((N[F] * n[:, None]).sum(2) > np.cos(np.radians(0.5))).all(1)  # у изогнутой поверхности нормали вершин расходятся
    for seed in np.argsort(-area):
        if area[seed] < 2e-4:
            break
        if part[seed] >= 0 or not pure[seed]:
            continue
        mine, front = {seed}, [seed]
        while front:
            k = front.pop()
            for q in link.indices[link.indptr[k]:link.indptr[k + 1]]:
                # у игольчатых треугольников нормаль случайна, им достаточно лежать в плоскости
                if q not in mine and part[q] < 0 and abs((c[q] - c[seed]) @ n[seed]) < 0.01 and (n[q] @ n[seed] > limit or area[q] < 1e-5):
                    mine.add(q); front.append(q)
        mine = np.fromiter(mine, int)
        if area[mine].sum() < least:
            continue
        part[mine] = len(level); level.append((n[mine] * area[mine][:, None]).sum(0))
    # вершины плоских граней отделяем от соседей
    key, new = np.unique(np.c_[F.ravel(), np.repeat(part, 3)], axis=0, return_inverse=True)
    V, N, F = V[key[:, 0]], N[key[:, 0]].copy(), new.reshape(-1, 3)
    if level:
        e = np.array(level); e /= np.linalg.norm(e, axis=1)[:, None]
        on = key[:, 1] >= 0; N[on] = e[key[on, 1]]
    out = [x.copy() for x in ao(V, N, scene, size, near=near)]
    for k in range(len(level)):
        f = np.where(part == k)[0]
        rng = np.random.default_rng(1); f = rng.choice(f, 300, p=area[f] / area[f].sum())
        w = rng.dirichlet([1, 1, 1], 300)
        P = (V[F[f]] * w[:, :, None]).sum(1)
        for x, tone in zip(out, ao(P, np.repeat(e[k][None], 300, 0), scene, size, near=near)):
            x[key[:, 1] == k] = tone.mean()
    print("плоских граней", len(level))
    return V, N, F, tuple(out)


def brep(g, exact=False):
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
    V, N, F = np.array(V), np.array(N), np.array(F)
    return outline(V, N, F, g) if exact else (V, N, F)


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


def rest(V, N, F, light, pit, scene, stones, size, step=0.45):
    """Мягкая тень под камнем на лицевой стороне листа: её мельчим, иначе тень тянется полосами по большим треугольникам."""
    T = V[F]; top = np.median(T[(N[F][:, :, 2] > 0.9999).all(1)][:, :, 2].max(1))
    face = (N[F][:, :, 2] > 0.9999).all(1) & (np.abs(T[:, :, 2] - top) < 0.03).all(1)
    tone = light[F[face]].mean()
    v, f = trimesh.remesh.subdivide_to_size(V, F[face], max_edge=step, max_iter=20)
    v, at = np.unique(v.round(5), axis=0, return_inverse=True); f = at.ravel()[f]
    n = np.tile([0.0, 0.0, 1.0], (len(v), 1))
    both = trimesh.util.concatenate([scene, *(trimesh.Trimesh(a, c, process=False) for a, _, c in stones)])
    sky = 0.75 * ao(v, n, scene, size, rays=400) + 0.25 * ao(v, n, both, size, rays=400)  # камень прозрачный и почти не заслоняет
    shade = np.minimum(sky - np.percentile(sky, 95), 0)
    print("тень под камнем", len(v), "точек, глубина", shade.min().round(2))
    keep = F[~face]; used, back = np.unique(keep, return_inverse=True)
    return (np.vstack([V[used], v]), np.vstack([N[used], n]), np.vstack([back.reshape(-1, 3), f + len(used)]),
            np.r_[light[used], tone + 0.75 * shade], np.r_[pit[used], np.zeros(len(v))])


def chain(lug=(12.5, 17.06), wire=0.4, bend=0.95, half=1.3):
    """Якорная цепь через два ушка подвески, лежит петлёй вокруг шеи. В исходном файле цепи нет, эта построена кодом."""
    from scipy.interpolate import CubicSpline
    x, y = lug
    P = np.array([(-x, y, 0), (-x - 4.5, y + 8, -1.5), (-34, y + 27, -18), (-51, y + 36, -48), (-41, y + 42, -82), (0, y + 45, -103)], float)
    P = np.vstack([P, (P * [-1, 1, 1])[::-1][1:]])
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    path = CubicSpline(t, P)(np.linspace(0, t[-1], 6000))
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
        spot = lambda q: np.array([np.interp(q, s, path[:, j]) for j in range(3)])
        c = spot(d); e = spot(d + 1) - spot(d - 1); e /= np.linalg.norm(e)
        away = np.array([c[0], 0, c[2] + 52]); away /= np.linalg.norm(away)          # наружу от шеи
        z = np.array([0, 0, 1.0]); z = z + (away - z) * min(min(d, s[-1] - d) / 20, 1)  # у ушек звено стоит по отверстию
        z -= e * (z @ e); z /= np.linalg.norm(z); side = np.cross(e, z)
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
    """Печатка размера k: только металл, гладкая площадка без гнезда. Закрытой заготовки 45 в файле нет: берём 47 и ужимаем до ⌀ 14,4, ширина та же."""
    V, N, F = brep(list(r.File3dm.Read(SRC + SIZES[0]).Objects)[SIZES[1][k]].Geometry, True)
    if k == 0:
        q = np.array([0.96, 1, 0.96])
        V, N = V * q, N / q
        N /= np.linalg.norm(N, axis=1)[:, None]
    return {"metal": [V, N, F]}


def trio(tilt=9, gap=0.25, coat=0.12):
    """Три каффы вместе, как набор Cuff Trio у Copine: разрезы в одну сторону, соседние наклонены на tilt градусов.
    Возвращает части модели и места камней. Тонкая каффа — под эмалью, слой coat мм поверх металла."""
    from scipy.spatial import cKDTree
    got = []
    for name in ("cuff-slim", "cuff-bold", "cuff-pave"):
        f, groups, _ = PIECES[name]
        g = list(r.File3dm.Read(SRC + f).Objects)[groups["metal"][0]].Geometry
        ends = polish(g) if name == "cuff-pave" else None
        V, N, F = join(ends) if ends else brep(g, True)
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
    k = len(ends[0][2])  # каффа с камнями идёт последней: сначала тело, затем торцы с клеймом
    metal = list(put[2][:2]) + [put[2][2][:k]]
    stamp = [np.vstack([p[0] for p in put]), np.vstack([p[1] for p in put]), np.vstack([put[0][2], put[1][2] + n[1], put[2][2][k:] + n[2]])]
    V, N, F = put[0][:3]
    return {"metal": tidy(*metal), "stamp": tidy(*stamp), "enamel": [V + N * coat, N.copy(), F.copy()]}, put[2][3]


def wrapped(path="hand mill - wrap.3dm", keep=0.25):
    """Кольцо из рук после gh-scripts/GradientShrinkWrap.cs: одна сплошная сетка, упрощаем до доли keep."""
    import shutil, subprocess, tempfile
    g = list(r.File3dm.Read(SRC + path).Objects)[0].Geometry
    V = np.array([(p.X, p.Y, p.Z) for p in g.Vertices])
    F = np.array([t for i in range(g.Faces.Count) for a in [tuple(g.Faces[i])]
                  for t in ([a[:3]] + ([(a[0], a[2], a[3])] if len(a) > 3 and a[2] != a[3] else []))])
    m = trimesh.Trimesh(V, F, process=False)
    if m.volume < 0:
        m.invert()
    print("сетка замкнута:", m.is_watertight, "вес в серебре, г:", round(m.volume * 0.01036, 1), "треугольников", len(F))
    with tempfile.TemporaryDirectory() as tmp:
        a, b = os.path.join(tmp, "a.glb"), os.path.join(tmp, "b.glb")
        trimesh.Trimesh(m.vertices, m.faces, vertex_normals=m.vertex_normals, process=False).export(a, include_normals=True)
        subprocess.run([shutil.which("npx"), "--yes", "gltfpack", "-i", a, "-o", b, "-noq", "-si", str(keep), "-se", "0.001"], check=True, stdout=subprocess.DEVNULL)
        low = trimesh.load(b, process=False, force="mesh")
    print("после упрощения", len(low.faces))
    return {"metal": [np.array(low.vertices), np.array(low.vertex_normals), np.array(low.faces)]}


SPIDER = {"spider-eyes-cast": "01-cast.npz", "spider-eyes-hammer": "02-hammer.npz", "spider-eyes-fur": "03-fur.npz", "spider-eyes-shell": "04-shell.npz"}


def signet(path, keep=0.35):
    """Spider Eyes, одна из четырёх фактур, из ring-generator/signets-v14 (rings14.py): фактурный металл упрощаем до доли keep.
    Возвращает металл и места камней: центр рундиста, направление площадки, диаметр; затем темноту пор и зерно."""
    import shutil, subprocess, tempfile
    from scipy.spatial import cKDTree
    D = np.load(SRC + path)
    with tempfile.TemporaryDirectory() as tmp:
        a, b = os.path.join(tmp, "a.glb"), os.path.join(tmp, "b.glb")
        m = trimesh.Trimesh(D["v"], D["f"], process=False)
        print("сетка замкнута:", m.is_watertight, "вес в серебре, г:", round(m.volume * 0.01036, 1), "треугольников", len(m.faces))
        trimesh.Trimesh(D["v"], D["f"], vertex_normals=D["n"], process=False).export(a, include_normals=True)
        subprocess.run([shutil.which("npx"), "--yes", "gltfpack", "-i", a, "-o", b, "-noq", "-si", str(keep), "-se", "0.001"], check=True, stdout=subprocess.DEVNULL)
        low = trimesh.load(b, process=False, force="mesh")
    print("после упрощения", len(low.faces))
    S = []
    for g in trimesh.Trimesh(D["gv"], D["gf"], process=True).split(only_watertight=False):
        P = np.array(g.vertices); o = P.mean(0)
        w, E = np.linalg.eigh(np.cov((P - o).T))
        n = E[:, 0 if w[1] - w[0] > w[2] - w[1] else 2]  # ось камня: два других направления равны
        h = (P - o) @ n
        if (h > h.max() - 1e-3).sum() < (h < h.min() + 1e-3).sum():  # шип один, вершин площадки восемь
            n, h = -n, -h
        R = np.ptp(h) / 1.158  # высота камня = 0,3 + 0,858 радиуса
        S.append(np.r_[P[h > h.max() - 1e-3].mean(0) - n * 0.3 * R, n, 2 * R])
    at = cKDTree(D["v"]).query(low.vertices)[1]  # нормали и поры берём из плотной сетки
    # stamp, а не metal: pack.py такую часть больше не упрощает, иначе на гладком плече видны треугольники
    return {"stamp": [np.array(low.vertices), D["n"][at].astype(float), np.array(low.faces)]}, np.array(S), D["pt"][at], D["w"][at]


OPENWORK = ("openwork-ring", "openwork-pendant", "openwork-earring")  # из ring-generator/openwork (openwork.py)
GOTHIC = {"gothic-ring": 0.13, "gothic-bracelet": 0.13, "gothic-earring": 0.17}  # из ring-generator/gothic (gothic.py): какую долю треугольников оставить
# beam-ring строит beam_set.py
BUILT = ("beam-ring", "skyline-ring", "plate-ring", "skyline-earrings", "pink-necklace", "opal-necklace", "trapeze-ring", "kite-ring", "slab-earrings", "flat-trio", "beam-cuff", "beam-earrings", "fold-pendant")  # из ring-generator/photo-rings (built_rings.py и photo_set.py): камни в .json, золотые касты отдельной частью gold
PHOTO = ("square-glass", "pearl-bar", "fang-crown", "pearl-nest", *OPENWORK, *GOTHIC, *BUILT, "face-piece")  # face-piece из ring-generator/face-piece


SHEET = ("trapeze-ring", "kite-ring", "slab-earrings", "flat-trio", "fold-pendant")  # плоский лист: у каждой грани один тон, иначе от лапок тянутся полосы
SMOOTH = ("pearl", "silicone", "clear", "gold", "rock", "opal")  # без патины и литейного зерна
TONE = {}


def planes(V, N, F, tree, dense, turn=1.0):
    """Плоским треугольникам — точная нормаль плоскости, иначе у рёбер отражение гнётся. Плоский тот, внутри которого нормали плотной сетки
    расходятся меньше чем на turn градусов. Возвращает части и номера исходных вершин."""
    P = V[F]; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); area = np.linalg.norm(n, axis=1) / 2; n /= np.maximum(2 * area, 1e-12)[:, None]
    mid = P.mean(1); Q = np.stack([mid, *(mid * 0.4 + P[:, k] * 0.6 for k in range(3))], 1)
    q = dense[tree.query(Q.reshape(-1, 3), workers=8)[1]].reshape(-1, 4, 3)
    flat = (area > 4e-3) & ((q * n[:, None]).sum(2).min(1) > np.cos(np.radians(turn)))
    print("плоских треугольников", flat.sum(), "из", len(F), "площадь", round(area[flat].sum() / area.sum(), 2))
    # одинаковые вершины с одинаковой нормалью остаются общими
    key = np.c_[F[flat].ravel(), np.repeat(n[flat], 3, 0).round(2) * 100].astype(int); _, one, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    f = F.copy(); f[flat] = len(V) + inv.reshape(-1, 3); back = np.r_[np.arange(len(V)), F[flat].ravel()[one]]
    used, f = np.unique(f, return_inverse=True); NN = np.vstack([N, np.repeat(n[flat], 3, 0)[one]])
    return V[back][used], NN[used], f.reshape(-1, 3), back[used]


def photo_ring(name, keep=0.3):
    """Кольца по фото из ring-generator/photo-rings (photo_rings.py): металл и вставка, стекло или жемчужина.
    У кольца без вставки вместо неё патина и зерно в каждой вершине."""
    import shutil, subprocess, tempfile
    from scipy.spatial import cKDTree
    D = np.load(SRC + name + ".npz")
    if "sv" in D and name in SHEET:  # построено по точным контурам, а не по сетке: упрощать нечего, нормали уже верные
        return {"stamp": [D["v"], D["n"].astype(float), D["f"]]}, D["pt"], D["w"]
    if "exact" in D:  # точная геометрия с огранёнными вставками: упрощать нечего
        parts, at = {"stamp": [D["v"], D["n"].astype(float), D["f"]]}, np.arange(len(D["v"]))
    else:
        with tempfile.TemporaryDirectory() as tmp:
            a, b = os.path.join(tmp, "a.glb"), os.path.join(tmp, "b.glb")
            trimesh.Trimesh(D["v"], D["f"], vertex_normals=D["n"], process=False).export(a, include_normals=True)
            subprocess.run([shutil.which("npx"), "--yes", "gltfpack", "-i", a, "-o", b, "-noq", "-si", str(keep), "-se", f"{min(0.0006, 0.02 / np.ptp(D['v'], axis=0).max()):.7f}"], check=True, stdout=subprocess.DEVNULL)
            low = trimesh.load(b, process=False, force="mesh")
        print("после упрощения", len(low.faces))
        tree = cKDTree(D["v"]); at = tree.query(low.vertices)[1]
        parts = {"stamp": [np.array(low.vertices), D["n"][at].astype(float), np.array(low.faces)]}
        if name in BUILT:
            *parts["stamp"], back = planes(*parts["stamp"], tree, D["n"]); at = at[back]
    if "gv" in D:
        parts["gold"] = [D["gv"], D["gn"].astype(float), D["gf"]]
    if "clear_v" in D:  # прозрачный диск застёжки
        parts["clear"] = [D["clear_v"], D["clear_n"].astype(float), D["clear_f"]]
    for kind in ("rock", "opal"):  # непрозрачные вставки: вместо зерна у них тон камня
        if f"{kind}_v" in D:
            parts[kind] = [D[f"{kind}_{k}"] for k in "vnf"]; TONE[kind] = D[f"{kind}_w"]
    for k in D.files:  # огранённые вставки не круглой формы: у каждой свои плоскости, поэтому и своё имя материала
        if k.startswith("cut-") and k.endswith("_v"):
            parts["facet" + k[3:-2]] = [D[k[:-1] + q] for q in "vnf"]
    if "kind" in D:
        if "seats" not in D:  # вставку в местах seats build кладёт в .json, в .glb она одна, размером 1 мм
            parts[str(D["kind"])] = [D["sv"], D["sn"], D["sf"]]
        if "w" not in D:
            return parts, None, None
    return parts, D["pt"][at], D["w"][at]


names = sys.argv[1:] or [*PIECES, "cuff-trio", "hand-mill"]
if "sizes" in names:
    names = [n for n in names if n != "sizes"] + [f"size-{k}" for k in range(6)]

for name in names:
    f, groups, rx = PIECES.get(name, ("", {}, {"cuff-trio": 0, **dict.fromkeys(SPIDER, 90), **dict.fromkeys(PHOTO, 0), "face-piece": -90}.get(name, -90)))
    stl = f.endswith(".stl")
    objs = [] if stl or not f else list(r.File3dm.Read(SRC + f).Objects)
    placed = pores = grain = None  # pores — патина (1 светлый металл), grain — зерно (0 гладко, 1 грубо)
    if name == "cuff-trio":
        parts, placed = trio()
    elif name == "hand-mill":
        parts = wrapped()
    elif name in SPIDER:
        parts, stones, pores, grain = signet(SPIDER[name])
    elif name in PHOTO:
        parts, pores, grain = photo_ring(name, {"openwork-pendant": 0.16, "face-piece": 0.45, "beam-ring": 0.08, "beam-cuff": 0.08, "beam-earrings": 0.1, "fold-pendant": 0.08, "skyline-ring": 0.1, "plate-ring": 0.12, "skyline-earrings": 0.12, "pink-necklace": 0.08, "opal-necklace": 0.2, "trapeze-ring": 0.06, "kite-ring": 0.06, "slab-earrings": 0.05, "flat-trio": 0.05, "pearl-nest": 0.25, **GOTHIC}.get(name, 0.3))  # с цепью сетка втрое тяжелее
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
            if name == "cuff-pave":
                (V, N, F), parts["stamp"] = polish(objs[i].Geometry)
            else:
                V, N, F = crease_normals(trimesh.load(SRC + f)) if stl else brep(objs[i].Geometry, mat == "metal")
            VV.append(V); NN.append(N); FF.append(F + n); n += len(V)
        parts[mat] = [np.vstack(VV), np.vstack(NN), np.vstack(FF)]
    solid = trimesh.util.concatenate([trimesh.Trimesh(V, F, process=False) for k, (V, N, F) in parts.items() if k not in ("gem", "enamel", "glass", "pearl", "silicone", "clear", "rock", "opal") and not k.startswith("facet")])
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
    allv = np.vstack([p[0] for k, p in parts.items()])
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
    if name in SPIDER:  # в .glb один камень диаметром 1 мм, размеры, места и цвета — в .json и data.ts
        S = np.c_[(stones[:, :3] - c) @ R.T, stones[:, 3:6] @ R.T, stones[:, 6]]
        json.dump(S.round(4).tolist(), open(OUT + name + ".json", "w"))
        print("камни", S.round(2).tolist())
        V, N, F = brilliant(0.99)
        parts["gem"] = [V @ R + c, N @ R, F]
    if name in (*OPENWORK, *BUILT) and "seats" in (D := np.load(SRC + name + ".npz")):
        S = D["seats"].astype(float); S[:, :3] -= c
        json.dump(S.round(4).tolist(), open(OUT + name + ".json", "w"))
        V, N, F = (D["sv"], D["sn"], D["sf"]) if "sv" in D else brilliant(0.99)
        parts["gem"] = [V + c, N, F]
    sc = trimesh.Scene()
    for mat, (V, N, F) in parts.items():
        clear = mat == "gem" or mat.startswith("facet")
        if not clear:
            around = coated if mat == "enamel" else solid
            if (name not in SHEET or mat in SMOOTH) and (stl or name in ("hand-mill", *SPIDER, *PHOTO) or mat in ("chain", "enamel") or (mat == "metal" and "stamp" in parts)):  # клейм здесь нет
                light, pit = ao(V, N, around, size, near=size * 0.04)
                if name == "pearl-nest" and mat == "pearl":  # в гнезде жемчуг освещён и отражением от стенок
                    light = 0.6 + 0.4 * light
                if name in ("skyline-earrings", "beam-earrings") and mat == "gold":  # застёжка чистая: в узких пазах тень ложится зубцами
                    light, pit = np.maximum(light, 0.85), pit * 0
                if pores is not None and mat not in SMOOTH:
                    light = light * (0.25 + 0.75 * pores)
            else:
                V, N, F, (light, pit) = flats(V, N, F, around, size, size * 0.04)
                if name in SHEET and (stones := [p for k, p in parts.items() if k.startswith("facet")]):
                    V, N, F, light, pit = rest(V, N, F, light, pit, around, stones, size)
                if name in PHOTO and "calm" in (D := np.load(SRC + name + ".npz")):  # места (центр, радиус, тон), где тень не темнее тона: гравировка без черноты
                    for *q, r, tone in D["calm"]:
                        near = np.linalg.norm(V - q, axis=1) < r
                        light[near] = np.maximum(light[near], tone); pit[near] = 0
        m = trimesh.Trimesh((V - c) @ R.T, F, vertex_normals=N @ R.T, process=False)
        if not clear:
            k, g = ((np.clip(x, 0, 1) * 255).astype(np.uint8) for x in (light, pit))
            own = TONE.get(mat, None if mat in SMOOTH or name in SHEET else grain)
            b = k * 0 if own is None else (np.clip(own, 0, 1) * 255).astype(np.uint8)
            col = np.c_[k, g, b, np.full(len(k), 255)].astype(np.uint8)  # R — затенение, G — впадины, B — зерно
            m.visual = TextureVisuals(material=PBRMaterial(name=mat, metallicFactor=1.0, roughnessFactor=0.1))
            m.visual.vertex_attributes["color"] = col
        else:
            m.visual = TextureVisuals(material=PBRMaterial(name=mat))
        sc.add_geometry(m, node_name=mat, geom_name=mat)
    sc.export(OUT + name + ".glb", include_normals=True)
    print(name, (hi - lo).round(1), {k: len(p[2]) for k, p in parts.items()}, flush=True)
