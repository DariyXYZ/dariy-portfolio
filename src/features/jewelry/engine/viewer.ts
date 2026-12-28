import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { EnamelId, FinishId, PiecePose, SetStone, Wear } from "../types";
import { lensAt, setDawn, underLamp } from "./dawn";
import { createEnamel, createFinish, createOpal, createPearl, createRock, createSatin, createSilicone, createWorn, paintEnamel, STONE } from "./finishes";
import { createCrystal, createGemMaterial, extractPlanes } from "./gem-material";
import { Lens } from "./lens";
import { createStudio, type Studio } from "./studio";

type Loaded = { group: THREE.Group; metal: THREE.Mesh[]; gold: THREE.Mesh[]; gems: THREE.Mesh[]; enamel: THREE.Mesh[]; inlay: THREE.Mesh[]; worn: Wear; radius: number; detail: THREE.Sphere | null; outline: THREE.Vector3[] };

const FOV = 22;
const CLOSE_TIME = 1.1; // с, подход камеры к детали
const SCROLL_SLOPE = 0.47; // тангенс 25°: отвеснее — прокрутка страницы

/** Цветные огранённые вставки по имени части в модели: какой цвет остаётся от белого света. У зелёного турмалина два конца разные. */
const TINTS: Record<string, { ior: number; tone: number[]; end?: number[] }> = {
  red: { ior: 1.76, tone: [0.85, 0.06, 0.16] },
  rose: { ior: 1.63, tone: [0.84, 0.2, 0.15] },
  green: { ior: 1.63, tone: [0.03, 0.4, 0.42], end: [0.04, 0.4, 0.17] },
};

const STORE = "jewelry-models";

/** Модель из постоянного кеша браузера, а если её там нет — из сети. Адрес меняется вместе с файлом. */
async function fetchModel(url: string, priority: RequestPriority): Promise<ArrayBuffer> {
  const store = await globalThis.caches?.open(STORE).catch(() => undefined);
  const kept = await store?.match(url).catch(() => undefined);
  if (kept) return kept.arrayBuffer();
  const response = await fetch(url, { priority });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  await store?.put(url, response.clone()).catch(() => undefined);
  return response.arrayBuffer();
}

/** Прежние версии моделей из кеша убираем. */
async function forgetOld(urls: string[]): Promise<void> {
  const store = await globalThis.caches?.open(STORE);
  const keep = new Set(urls.map((url) => new URL(url, location.href).href));
  for (const request of (await store?.keys()) ?? []) if (!keep.has(request.url)) await store?.delete(request);
}

const idle = () =>
  new Promise<void>((done) => ("requestIdleCallback" in window ? requestIdleCallback(() => done(), { timeout: 1500 }) : setTimeout(done, 200)));

/** Ставит один и тот же камень во все гнёзда: рундист в центр гнезда, площадка наружу. */
function scatter(geometry: THREE.BufferGeometry, seats: number[][]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, undefined, seats.length);
  const up = new THREE.Vector3(0, 0, 1);
  const one = new THREE.Vector3(1, 1, 1);
  seats.forEach(([x, y, z, nx, ny, nz], i) => {
    const turn = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(nx, ny, nz).normalize());
    mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), turn, one));
  });
  return mesh;
}

/** Разные камни из одной огранки диаметром 1 мм: каждому свой размер и цвет. */
function setStones(geometry: THREE.BufferGeometry, stones: SetStone[], cube: THREE.CubeTexture): THREE.InstancedMesh[] {
  return stones.map(({ seat, tone }) => {
    const diameter = seat[6];
    const mesh = scatter(geometry.clone().scale(diameter, diameter, diameter), [seat]);
    const material = createGemMaterial(extractPlanes(mesh.geometry), cube);
    material.uniforms.uIor.value = tone ? 1.76 : STONE.ior;
    material.uniforms.uDispersion.value = tone ? 0.008 : STONE.dispersion;
    /* Цвет не зависит от размера: поглощение на мм обратно пропорционально диаметру. */
    material.uniforms.uAbsorb.value.set(...(tone?.map((part) => -Math.log(part) / (1.6 * diameter)) ?? STONE.absorb));
    mesh.material = material;
    mesh.userData.ownColor = true;
    return mesh;
  });
}

/** gltfpack хранит числа сжато: разворачиваем в float и сразу применяем матрицу узла. */
function bake(mesh: THREE.Mesh): THREE.BufferGeometry {
  const source = mesh.geometry;
  const geometry = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "color"]) {
    const from = source.getAttribute(name);
    if (!from) continue;
    const data = new Float32Array(from.count * 3);
    for (let i = 0; i < from.count; i++) {
      data[i * 3] = from.getX(i);
      data[i * 3 + 1] = from.getY(i);
      data[i * 3 + 2] = from.getZ(i);
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(data, 3));
  }
  /* В красном канале запечено затенение, в зелёном — впадины для чернения, в синем — зерно: 0 гладко, 1 грубо. */
  const baked = geometry.getAttribute("color");
  if (baked) {
    const pit = new Float32Array(baked.count);
    const grain = new Float32Array(baked.count);
    for (let i = 0; i < baked.count; i++) {
      const light = baked.getX(i);
      pit[i] = baked.getY(i);
      grain[i] = baked.getZ(i);
      baked.setXYZ(i, light, light, light);
    }
    geometry.setAttribute("pit", new THREE.BufferAttribute(pit, 1));
    geometry.setAttribute("grain", new THREE.BufferAttribute(grain, 1));
  }
  geometry.setIndex(source.getIndex());
  geometry.applyMatrix4(mesh.matrixWorld);
  source.dispose();
  return geometry;
}

/** Обычный въезд изделия и медленный, при входе на страницу. */
const ENTRY = { from: -1.1, time: 0.9, zoom: 0.12, ease: (t: number) => Math.pow(1 - t, 3) };
/** Свет открывается за light секунд, а поворот всё это время тормозит и сходит на нет позже, без заметной остановки. */
const DAWN = { from: 0.95, time: 14, light: 5, zoom: 0, ease: (t: number) => Math.pow(1 - t, 4) };

/** Длинная ось кристалла, лежащего в плоскости XY, делённая на его длину: вдоль камня получается от -0,5 до 0,5. Направлена вправо. */
function longAxis(geometry: THREE.BufferGeometry): THREE.Vector3 {
  const points = geometry.getAttribute("position");
  const center = geometry.boundingBox!.getCenter(new THREE.Vector3());
  let xx = 0, xy = 0, yy = 0;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) - center.x, y = points.getY(i) - center.y;
    xx += x * x;
    xy += x * y;
    yy += y * y;
  }
  const turn = Math.atan2(2 * xy, xx - yy) / 2;
  const axis = new THREE.Vector3(Math.cos(turn), Math.sin(turn), 0);
  const along = Array.from({ length: points.count }, (_, i) => points.getX(i) * axis.x + points.getY(i) * axis.y);
  return axis.divideScalar(Math.max(...along) - Math.min(...along));
}

function hasMaterial(root: THREE.Object3D, name: string): boolean {
  let found = false;
  root.traverse((node) => {
    if (node instanceof THREE.Mesh && (node.material as THREE.Material).name === name) found = true;
  });
  return found;
}

export class JewelryViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  private studio: Studio;
  private photos = new Map<string, Promise<THREE.Texture>>();
  private readonly lens = new Lens(innerWidth < 700 ? 20 : 40);
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private cache = new Map<string, Promise<Loaded>>();
  private wanted: Promise<Loaded> | null = null;
  private files = new Map<string, Promise<ArrayBuffer>>();
  private finishes = new Map<string, THREE.Material>();
  private current: Loaded | null = null;
  private pose: PiecePose = { rotation: [0, 0, 0], fit: 1 };
  private finish: FinishId = "silver";
  private enamel: EnamelId = "none";
  private readonly enamelMaterial = underLamp(createEnamel());
  private request = 0;

  private ratio = Math.min(devicePixelRatio, 2);
  private slow = 0;
  private frame = 0;
  private last = 0;
  private visible = true;
  private disposed = false;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");

  private velocity = new THREE.Vector2();
  private pointer: { id: number; x: number; y: number } | null = null;
  /** turning: null — направление жеста ещё неизвестно. */
  private swipe: { x: number; y: number; turning: boolean | null } | null = null;
  private touchedAt = -Infinity;
  private enter = 1;
  /** Въезд: с какого угла и за сколько секунд. */
  private entry = ENTRY;
  /** Свет при входе на страницу: 0 — темнота, 1 — студия целиком. */
  private dawn = 1;
  /** Подход к детали: 0 — изделие целиком, 1 — деталь в центре. */
  private close = 0;
  private closing = false;
  private offset = new THREE.Vector3();
  private marker: HTMLElement | null = null;
  private turned = 0;
  private observers: { disconnect: () => void }[] = [];

  /** onLost: видеокарта сбросила контекст, холст пуст и нужен новый просмотрщик. */
  constructor(private canvas: HTMLCanvasElement, private onLost: () => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.studio = createStudio(this.renderer, innerWidth < 700 ? 512 : 1024);
    this.scene.environment = this.studio.env;

    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onUp);
    canvas.addEventListener("touchstart", this.onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", this.onTouchMove, { passive: false });
    canvas.addEventListener("dblclick", this.reset);
    canvas.addEventListener("webglcontextlost", this.onLost);

    /* Новый размер стирает холст: рисуем в том же кадре, иначе изделие мигает. */
    const resize = new ResizeObserver(() => {
      this.resize();
      cancelAnimationFrame(this.frame);
      this.tick(performance.now());
    });
    resize.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.wake();
    });
    intersection.observe(canvas);
    this.observers.push(resize, intersection);
    this.resize();
  }

  async setPiece(url: string, pose: PiecePose, seats?: number[][], stones?: SetStone[], worn?: Wear, keepView = false): Promise<void> {
    const request = ++this.request;
    this.wanted = this.load(url, seats, stones, worn);
    const next = await this.wanted;
    if (this.disposed || request !== this.request || next === this.current) return;
    /* Шейдеры готовим до показа: прежнее изделие остаётся на экране и не замирает. */
    this.dress(next);
    await this.compile(next.group);
    if (this.disposed || request !== this.request) return;
    /* Другая версия того же изделия встаёт в том же повороте: так видно, что именно изменилось. */
    const view = keepView ? this.current?.group.quaternion.clone() : undefined;
    if (this.current) this.scene.remove(this.current.group);
    this.current = next;
    this.pose = pose;
    this.close = 0;
    this.closing = false;
    this.scene.add(next.group);
    this.applyFinish();
    if (view) {
      next.group.quaternion.copy(view);
      this.touchedAt = performance.now();
      this.wake();
      return;
    }
    this.reset();
    this.touchedAt = performance.now();
    this.enter = this.still.matches ? 1 : 0;
    /* Изделие въезжает поворотом и останавливается ровно в своём ракурсе. */
    this.entry = ENTRY;
    this.turned = this.enter ? 0 : ENTRY.from;
    this.rotate(0, this.turned);
    this.wake();
  }

  /** Вход на страницу: изделие выходит из темноты и поворачивается в свой ракурс. Один медленный поворот оставляем и при «уменьшить движение». */
  appear(): void {
    if (this.disposed) return;
    this.dawn = 0;
    setDawn(0);
    this.reset();
    this.entry = DAWN;
    this.enter = 0;
    this.turned = DAWN.from;
    this.rotate(0, this.turned);
    this.wake();
  }

  /** Под полосой загрузки скачиваем и разбираем все изделия: дальше они открываются сразу. onProgress получает долю от 0 до 1. */
  async preload(models: { url: string; seats?: number[][]; stones?: SetStone[]; worn?: Wear }[], onProgress: (part: number) => void): Promise<void> {
    let fetched = 0, parsed = 0;
    const tell = () => !this.disposed && onProgress((fetched * 0.8 + parsed * 0.2) / models.length);
    /* Качаем по четыре файла сразу, разбираем по очереди: разбор занимает главный поток. */
    const queue = models.map(({ url }) => url);
    const pull = async () => {
      for (let url = queue.shift(); url && !this.disposed; url = queue.shift()) {
        if (!this.cache.has(url)) await this.file(url, "low").catch(() => undefined);
        fetched++;
        tell();
      }
    };
    await Promise.all([pull(), pull(), pull(), pull()]);
    for (const { url, seats, stones, worn } of models) {
      if (this.disposed) return;
      await this.wanted?.catch(() => undefined);
      await idle();
      const loaded = await this.load(url, seats, stones, worn).catch(() => undefined);
      for (const gem of loaded?.gems ?? []) if (!this.disposed) await this.compile(gem);
      parsed++;
      tell();
    }
    await this.warmFinishes();
    await forgetOld(models.map(({ url }) => url)).catch(() => undefined);
  }

  /** Шейдер зависит от того, куда рисуем, поэтому готовим его для кадра объектива, а не для экрана. */
  private compile(object: THREE.Object3D): Promise<THREE.Object3D> {
    this.renderer.setRenderTarget(this.lens.target);
    const ready = this.renderer.compileAsync(object, this.camera, this.scene);
    this.renderer.setRenderTarget(null);
    return ready;
  }

  /** Материалы, которые ещё не выбирали: первое нажатие на них тоже должно быть мгновенным. */
  private async warmFinishes(): Promise<void> {
    const metal = this.current?.metal[0];
    if (!metal) return;
    for (const id of ["gold", "black", "wax", "zebra"] as const) {
      await idle();
      if (this.disposed) return;
      await this.compile(new THREE.Mesh(metal.geometry, this.material(id)));
    }
  }

  private file(url: string, priority: RequestPriority = "high"): Promise<ArrayBuffer> {
    let file = this.files.get(url);
    if (!file) {
      file = fetchModel(url, priority);
      file.catch(() => this.files.delete(url));
      this.files.set(url, file);
    }
    return file;
  }

  /** Камера плавно подходит к детали или возвращается к изделию целиком. */
  setCloseUp(on: boolean): void {
    this.closing = on;
    this.wake();
  }

  /** Элемент страницы, который держится справа от детали. */
  setMarker(marker: HTMLElement | null): void {
    this.marker = marker;
    this.wake();
  }

  setFinish(finish: FinishId): void {
    this.finish = finish;
    this.applyFinish();
    this.wake();
  }

  setEnamel(enamel: EnamelId): void {
    this.enamel = enamel;
    this.applyFinish();
    this.wake();
  }

  /** Поворот с клавиатуры, в радианах. */
  nudge(x: number, y: number): void {
    this.rotate(x, y);
    this.touchedAt = performance.now();
    this.wake();
  }

  /** Неподвижный кадр крупным планом: для съёмки статичных картинок. */
  freeze(pose: PiecePose, offset: [number, number] = [0, 0]): void {
    this.pose = pose;
    this.enter = 1;
    this.reset();
    this.touchedAt = Infinity;
    this.velocity.set(0, 0);
    this.offset.set(offset[0], offset[1], 0);
    this.wake();
  }

  dispose(): void {
    this.disposed = true;
    setDawn(1);
    cancelAnimationFrame(this.frame);
    this.observers.forEach((o) => o.disconnect());
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onUp);
    this.canvas.removeEventListener("touchstart", this.onTouchStart);
    this.canvas.removeEventListener("touchmove", this.onTouchMove);
    this.canvas.removeEventListener("dblclick", this.reset);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.cache.forEach((promise) =>
      promise.then(({ metal, gold, gems, enamel, inlay }) => {
        [...metal, ...gold, ...enamel, ...inlay].forEach((m) => m.geometry.dispose());
        inlay.forEach((m) => (m.material as THREE.Material).dispose());
        gems.forEach((m) => { if (m instanceof THREE.InstancedMesh) m.dispose(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); });
      }).catch(() => undefined),
    );
    this.finishes.forEach((m) => m.dispose());
    this.enamelMaterial.dispose();
    this.lens.dispose();
    this.studio.dispose();
    this.photos.forEach((photo) => void photo.then((texture) => texture.dispose()).catch(() => undefined));
    this.renderer.dispose();
  }

  /** Фотография породы: горному хрусталю и розовому камню, у каждого своё изделие. */
  private photo(name: string): Promise<THREE.Texture> {
    const cached = this.photos.get(name);
    if (cached) return cached;
    const photo = new THREE.TextureLoader().loadAsync(`/jewelry/${name}.webp`).then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 8;
      if (this.disposed) texture.dispose();
      return texture;
    });
    this.photos.set(name, photo);
    photo.catch(() => this.photos.delete(name));
    return photo;
  }

  private load(url: string, seats?: number[][], stones?: SetStone[], worn: Wear = false): Promise<Loaded> {
    const cached = this.cache.get(url);
    if (cached) return cached;
    const promise = this.file(url).then((file) => this.loader.parseAsync(file, "")).then(async (gltf) => {
      const rock = hasMaterial(gltf.scene, "glass") ? await this.photo("quartz") : null;
      const ore = hasMaterial(gltf.scene, "rock") ? await this.photo("pink-stone") : null;
      this.files.delete(url);
      gltf.scene.updateMatrixWorld(true);
      const group = new THREE.Group();
      const metal: THREE.Mesh[] = [];
      const gold: THREE.Mesh[] = []; // гладкие касты: металл общий, без литейного зерна
      const gems: THREE.Mesh[] = [];
      const enamel: THREE.Mesh[] = [];
      const inlay: THREE.Mesh[] = []; // жемчуг, силикон, опал и розовый камень: свой материал, выбор металла его не меняет
      gltf.scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        const kind = (node.material as THREE.Material).name;
        const geometry = bake(node);
        if (kind === "gem" && stones) {
          const set = setStones(geometry, stones, this.studio.cube);
          geometry.dispose();
          gems.push(...set);
          group.add(...set);
          return;
        }
        if (kind.startsWith("facet")) {
          /* Багет или овал: материал у каждого свой, потому что плоскости граней свои. */
          const cut = new THREE.Mesh(geometry, createGemMaterial(extractPlanes(geometry), this.studio.cube));
          const tint = TINTS[kind.split("-")[1]];
          cut.material.uniforms.uIor.value = tint?.ior ?? STONE.ior;
          cut.material.uniforms.uDispersion.value = tint ? 0.008 : STONE.dispersion;
          const size = geometry.boundingBox!.getSize(new THREE.Vector3());
          const across = Math.min(size.x, size.y, tint?.ior === 1.63 ? size.z : Infinity);
          const absorb = (tone: number[]) => tone.map((part) => -Math.log(part) / (1.6 * across));
          cut.material.uniforms.uAbsorb.value.set(...(tint ? absorb(tint.tone) : STONE.absorb));
          if (tint?.ior === 1.63) cut.material.defines.OPEN = 1;
          if (tint?.end) {
            const axis = longAxis(geometry);
            cut.material.defines.TWO_TONE = 1;
            cut.material.uniforms.uAbsorbEnd.value.set(...absorb(tint.end));
            cut.material.uniforms.uGrow.value.set(...axis.toArray(), axis.dot(geometry.boundingBox!.getCenter(new THREE.Vector3())));
          }
          cut.userData.ownColor = true;
          gems.push(cut);
          group.add(cut);
          return;
        }
        const mesh = kind === "gem" && seats ? scatter(geometry, seats) : new THREE.Mesh(geometry);
        if (kind === "gem") mesh.material = createGemMaterial(extractPlanes(geometry), this.studio.cube);
        ({ gem: gems, gold, enamel, glass: gems, pearl: inlay, silicone: inlay, rock: inlay, opal: inlay }[kind] ?? metal).push(mesh);
        if (kind === "enamel") mesh.material = this.enamelMaterial;
        if (kind === "glass" && rock) {
          mesh.material = createCrystal(geometry, this.studio.cube, rock);
          mesh.userData.ownColor = true;
        }
        if (kind === "pearl") mesh.material = underLamp(createPearl());
        if (kind === "rock" && ore) {
          geometry.computeBoundingBox();
          mesh.material = underLamp(createRock(ore, geometry.boundingBox!));
        }
        if (kind === "opal") mesh.material = underLamp(createOpal());
        if (kind === "silicone") mesh.material = underLamp(createSilicone());
        group.add(mesh);
      });
      const box = new THREE.Box3();
      box.expandByObject(group);
      const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
      const coated = new THREE.Box3();
      enamel.forEach((m) => coated.expandByObject(m));
      const detail = coated.isEmpty() ? null : coated.getBoundingSphere(new THREE.Sphere());
      /* По нескольким сотням точек детали видно, где её правый край на экране. */
      const outline = enamel.flatMap(({ geometry }) => {
        const points = geometry.getAttribute("position");
        const step = Math.max(1, Math.floor(points.count / 400));
        return Array.from({ length: Math.floor(points.count / step) }, (_, i) => new THREE.Vector3().fromBufferAttribute(points, i * step));
      });
      return { group, metal, gold, gems, enamel, inlay, worn, radius, detail, outline };
    });
    promise.catch(() => this.cache.delete(url));
    this.cache.set(url, promise);
    return promise;
  }

  private material(id: FinishId, worn: Wear = false): THREE.Material {
    const key = `${id}-${worn}`;
    let material = this.finishes.get(key);
    if (!material) this.finishes.set(key, (material = underLamp((worn === "satin" ? createSatin : worn ? createWorn : createFinish)(id))));
    return material;
  }

  private applyFinish(): void {
    if (this.current) this.dress(this.current);
  }

  private dress(piece: Loaded): void {
    const material = this.material(this.finish, piece.worn);
    piece.metal.forEach((m) => (m.material = material));
    const cast = this.finish !== "wax" && this.finish !== "zebra";
    /* Касты гладкие и без литейного зерна, но металл у них тот же, что у всего изделия. */
    const smooth = this.material(this.finish);
    piece.gold.forEach((m) => (m.material = smooth));
    piece.inlay.forEach((m) => (m.visible = cast));
    paintEnamel(this.enamelMaterial, this.enamel);
    piece.enamel.forEach((m) => (m.visible = cast && this.enamel !== "none"));
    const { ior, dispersion, absorb } = STONE;
    piece.gems.forEach((m) => {
      m.visible = cast;
      if (m.userData.ownColor) return;
      const u = (m.material as THREE.ShaderMaterial).uniforms;
      u.uIor.value = ior;
      u.uDispersion.value = dispersion;
      /* В мелком камне луч проходит меньше: сырьё для россыпи берут гуще цветом. */
      u.uAbsorb.value.set(...absorb).multiplyScalar(m instanceof THREE.InstancedMesh ? 3.5 : 1);
    });
  }

  private reset = (): void => {
    if (!this.current) return;
    this.current.group.rotation.set(...this.pose.rotation);
    this.offset.set(0, 0, 0);
    this.velocity.set(0, 0);
    this.wake();
  };

  private rotate(x: number, y: number): void {
    this.current?.group.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0)));
  }

  private onDown = (e: PointerEvent): void => {
    if (!e.isPrimary || e.button !== 0) return;
    this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    this.canvas.setPointerCapture(e.pointerId);
    this.velocity.set(0, 0);
    this.wake();
  };

  private onMove = (e: PointerEvent): void => {
    if (this.pointer?.id !== e.pointerId) return;
    const k = 5 / Math.min(this.canvas.clientWidth, this.canvas.clientHeight);
    const y = (e.clientX - this.pointer.x) * k;
    const x = (e.clientY - this.pointer.y) * k;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    if (e.pointerType === "touch" && !this.swipe?.turning) return; // палец листает страницу или ещё не выбрал направление
    this.rotate(x, y);
    this.velocity.set(x, y).multiplyScalar(60);
    this.touchedAt = performance.now();
  };

  private onTouchStart = (e: TouchEvent): void => {
    const { clientX: x, clientY: y } = e.touches[0];
    this.swipe = { x, y, turning: e.touches.length > 1 ? false : null };
  };

  /** Палец по изделию: почти отвесный свайп листает страницу, любой другой вращает, и до отпускания выбор не меняется. */
  private onTouchMove = (e: TouchEvent): void => {
    const { swipe } = this;
    if (!swipe) return;
    if (swipe.turning === null) {
      const dx = Math.abs(e.touches[0].clientX - swipe.x);
      const dy = Math.abs(e.touches[0].clientY - swipe.y);
      if (dx + dy === 0) return;
      swipe.turning = dx > dy * SCROLL_SLOPE;
    }
    if (swipe.turning && e.cancelable) e.preventDefault();
  };

  private onUp = (e: PointerEvent): void => {
    if (this.pointer?.id !== e.pointerId) return;
    this.pointer = null;
    /* Палец остановился перед отпусканием: докручивать нечего. */
    if (performance.now() - this.touchedAt > 80) this.velocity.set(0, 0);
    this.touchedAt = performance.now();
  };

  /** Слабый телефон: после серии медленных кадров снижаем чёткость, а не плавность. */
  private adapt(ms: number): void {
    this.slow = ms > 40 && ms < 400 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow < 20 || this.ratio <= 1) return;
    this.slow = 0;
    this.ratio = Math.max(1, this.ratio * 0.75);
    this.resize();
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.wake();
  }

  private wake(): void {
    if (this.disposed || this.frame || !this.visible) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Точка изделия с учётом поворота и масштаба, без сдвига. */
  private place(point: THREE.Vector3): THREE.Vector3 {
    const { group } = this.current!;
    return point.clone().multiply(group.scale).applyQuaternion(group.quaternion);
  }

  private placeMarker(): void {
    const { marker, current, canvas } = this;
    if (!marker || !current?.detail) return;
    /* Плюс стоит вплотную справа от детали, на высоте её правого края. */
    const points = current.outline.map((point) => point.clone().applyMatrix4(current.group.matrixWorld).project(this.camera));
    const right = Math.max(...points.map((p) => p.x));
    const left = Math.min(...points.map((p) => p.x));
    const rim = points.filter((p) => p.x > right - (right - left) * 0.2);
    const middle = rim.reduce((sum, p) => sum + p.y, 0) / rim.length;
    const edge = 24;
    const x = THREE.MathUtils.clamp(((right + 1) / 2) * canvas.clientWidth + 14, edge, canvas.clientWidth - edge);
    const y = THREE.MathUtils.clamp(((1 - middle) / 2) * canvas.clientHeight, edge, canvas.clientHeight - edge);
    marker.style.transform = `translate(${canvas.offsetLeft + x}px, ${canvas.offsetTop + y}px) translate(-50%, -50%)`;
  }

  private tick = (now: number): void => {
    this.frame = 0;
    this.adapt(now - this.last);
    const dt = THREE.MathUtils.clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    const { current } = this;
    if (!current || this.disposed) return;

    let moving = false;
    if (this.pointer) moving = true;
    else if (this.velocity.lengthSq() > 1e-4) {
      this.rotate(this.velocity.x * dt, this.velocity.y * dt);
      this.velocity.multiplyScalar(Math.exp(-3.2 * dt));
      moving = true;
    }
    if (this.enter < 1) {
      this.enter = Math.min(1, this.enter + dt / this.entry.time);
      const turn = this.entry.from * this.entry.ease(this.enter);
      const step = turn - this.turned;
      this.turned = turn;
      this.rotate(0, step);
      moving = true;
    }

    if (this.dawn < 1) {
      this.dawn = Math.min(1, this.dawn + dt / DAWN.light);
      setDawn(this.dawn);
      moving = true;
    }

    if (this.close !== Number(this.closing)) {
      this.close = THREE.MathUtils.clamp(this.close + ((this.closing ? 1 : -1) * dt) / CLOSE_TIME, 0, 1);
      moving = true;
    }

    const scale = 1 - this.entry.ease(this.enter) * this.entry.zoom;
    current.group.scale.setScalar(scale / current.radius);
    /* Вписываем единичную сферу в меньшую сторону кадра. */
    const half = THREE.MathUtils.degToRad(FOV / 2);
    /* В узком кадре сфера почти пустая по углам: можно подойти ближе. */
    const fit = Math.min(1, this.camera.aspect * (this.camera.aspect < 1 ? 1.18 : 1));
    const { detail } = current;
    let zoom = this.pose.fit;
    current.group.position.copy(this.offset);
    if (detail && this.close > 0) {
      const ease = THREE.MathUtils.smootherstep(this.close, 0, 1);
      zoom *= Math.pow((0.6 * current.radius) / detail.radius / this.pose.fit, ease);
      /* Сдвиг делим на увеличение: деталь идёт к центру экрана ровно, а не вылетает за край. */
      const shift = 1 - ((1 - ease) * this.pose.fit) / zoom;
      current.group.position.sub(this.place(detail.center).multiplyScalar(shift));
    }
    this.camera.position.set(0, 0, 1.12 / (Math.sin(half) * fit * zoom));
    this.camera.updateProjectionMatrix();
    current.group.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    current.gems.forEach((m) =>
      (m.material as THREE.ShaderMaterial).uniforms.uEye.value
        .copy(this.camera.position)
        .applyMatrix4(m.matrixWorld.clone().invert()),
    );
    this.placeMarker();
    this.lens.render(this.renderer, this.scene, this.camera, this.finish === "zebra" ? 0 : lensAt(this.dawn));
    if (moving && this.visible) this.frame = requestAnimationFrame(this.tick);
  };
}
