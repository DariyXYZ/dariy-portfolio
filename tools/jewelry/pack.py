"""Сжимает .glb из build_glb.py для сайта. Запуск: python pack.py вход.glb выход.glb

Плотные гладкие части упрощаем, клейма нет: иначе контур становится гранёным.
"""
import os, shutil, subprocess, sys, tempfile
import numpy as np, trimesh

ERROR = float(os.environ.get("ERROR", 0.0015))  # допустимое отклонение, мм: при 0,006 на плоских гранях видны лучи от кромки
RATIO = os.environ.get("RATIO", "0.3")  # меньше этой доли треугольников не оставлять; lap-bangle собран с ERROR=0.0045 RATIO=0.1


def gltfpack(*args):
    subprocess.run([shutil.which("npx"), "--yes", "gltfpack", *args], check=True, stdout=subprocess.DEVNULL)


def alone(name, mesh, path):
    scene = trimesh.Scene()
    scene.add_geometry(mesh, node_name=name, geom_name=name)
    scene.export(path, include_normals=True)


source, target = sys.argv[1:3]
parts = dict(trimesh.load(source, process=False).geometry)
with tempfile.TemporaryDirectory() as tmp:
    for name, mesh in list(parts.items()):
        # клеймо лежит в stamp; если его нет, оно внутри metal, и такой металл трогаем только у очень плотных моделей
        dense = len(mesh.faces) > (150_000 if name == "metal" and "stamp" not in parts else 20_000)
        if name in ("gem", "stamp", "chain", "glass", "pearl", "silicone", "rock", "opal") or name.startswith("facet") or not dense:
            continue
        a, b = os.path.join(tmp, "a.glb"), os.path.join(tmp, "b.glb")
        alone(name, mesh, a)
        gltfpack("-i", a, "-o", b, "-noq", "-km", "-kn", "-sv", "-si", RATIO, "-se", f"{ERROR / np.ptp(mesh.vertices, axis=0).max():.7f}")
        parts[name] = next(iter(trimesh.load(b, process=False).geometry.values()))
        assert "color" in parts[name].visual.vertex_attributes, "потерялось затенение"
        print(name, len(mesh.faces), "->", len(parts[name].faces))
    scene = trimesh.Scene()
    for name, mesh in parts.items():
        mesh.visual.material.name = name
        scene.add_geometry(mesh, node_name=name, geom_name=name)
    whole = os.path.join(tmp, "whole.glb")
    scene.export(whole, include_normals=True)
    gltfpack("-i", whole, "-o", target, "-cc", "-km", "-kn", "-vn", "12", "-vp", "16", "-vc", "8")
print(target, os.path.getsize(target) // 1024, "КБ")
