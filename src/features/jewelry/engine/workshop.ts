import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { EnamelId, FinishId, Pair, SetStone, Wear } from "../types";
import { type Focus, setDawn, setShade, underLamp } from "./dawn";
import { createClear, createEnamel, createFinish, createOpal, createPearl, createRock, createSatin, createSilicone, createWorn, paintEnamel, STONE } from "./finishes";
import { createCrystal, createGemMaterial, extractPlanes } from "./gem-material";
import { Lens } from "./lens";
import { createStudio, type Studio } from "./studio";

export type Loaded = { group: THREE.Group; metal: THREE.Mesh[]; gold: THREE.Mesh[]; gems: THREE.Mesh[]; enamel: THREE.Mesh[]; inlay: THREE.Mesh[]; worn: Wear; radius: number; detail: THREE.Sphere | null; outline: THREE.Vector3[] };

/** Экран на странице, который рисует мастерская. */
export type View = { readonly metal: THREE.Mesh | undefined; dressed: () => void; relit: () => void; resize: () => void; wake: () => void };

const RUBY = { ior: 1.76, tone: [0.85, 0.06, 0.16] };

const STORE = "jewelry-models";

/** Запечённая тень днём сильнее, иначе в белой комнате фактура сливается. */
const DAY_SHADE = 1.3;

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

/** Вторая серьга пары: те же сетки и материалы, поэтому видеопамяти она почти не занимает. */
function second(list: THREE.Mesh[], { gap, mirror }: Pair, group: THREE.Group): THREE.Mesh[] {
  return list.map((mesh) => {
    const twin = mesh.clone();
    mesh.position.x = -gap / 2;
    twin.position.x = gap / 2;
    if (mirror) twin.scale.x = -1;
    [mesh, twin].forEach((node) => node.updateMatrix());
    group.add(twin);
    return twin;
  });
}

/** Расстояние от центра вращения до самой дальней точки изделия. */
function reach(group: THREE.Group): number {
  const point = new THREE.Vector3();
  const place = new THREE.Matrix4();
  let far = 0;
  group.children.forEach((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const points = (node.geometry as THREE.BufferGeometry).getAttribute("position");
    const copies = node instanceof THREE.InstancedMesh ? node.count : 1;
    for (let copy = 0; copy < copies; copy++) {
      if (node instanceof THREE.InstancedMesh) node.getMatrixAt(copy, place);
      else place.identity();
      place.premultiply(node.matrix);
      for (let i = 0; i < points.count; i++) far = Math.max(far, point.fromBufferAttribute(points, i).applyMatrix4(place).lengthSq());
    }
  });
  return Math.sqrt(far);
}

function hasMaterial(root: THREE.Object3D, name: string): boolean {
  let found = false;
  root.traverse((node) => {
    if (node instanceof THREE.Mesh && (node.material as THREE.Material).name.startsWith(name)) found = true;
  });
  return found;
}

/**
 * Одна видеокарта на всю страницу: свет, материалы, объектив и разобранные модели общие для всех экранов.
 * Кадр рисуется в скрытом холсте и копируется в холст того экрана, который его попросил.
 */
export class Workshop {
  private readonly canvas = document.createElement("canvas");
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(22, 1, 0.1, 100);
  private studio: Studio;
  private readonly studios = new Map<boolean, Studio>();
  private readonly photos = new Map<string, Promise<THREE.Texture>>();
  private scratches: THREE.Texture | null = null;
  private readonly lens = new Lens(innerWidth < 700 ? 20 : 40);
  private readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private readonly cache = new Map<string, Promise<Loaded>>();
  private readonly files = new Map<string, Promise<ArrayBuffer>>();
  private readonly finishes = new Map<string, THREE.Material>();
  private readonly enamelMaterial = underLamp(createEnamel());
  private readonly views = new Set<View>();
  private finish: FinishId = "silver";
  private enamel: EnamelId = "none";
  private slow = 0;
  /** Что сейчас ждёт экран: фоновая загрузка пропускает его вперёд. */
  wanted: Promise<Loaded> | null = null;
  ratio = Math.min(devicePixelRatio, 2);
  disposed = false;

  /** onLost: видеокарта сбросила контекст, нужна новая мастерская. */
  constructor(private readonly onLost: () => void, private night = true) {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.studio = this.studioFor(night);
    setShade(night ? 1 : DAY_SHADE);
    this.scene.environment = this.studio.env;
    this.canvas.addEventListener("webglcontextlost", this.onLost);
  }

  private studioFor(night: boolean): Studio {
    let studio = this.studios.get(night);
    if (!studio) this.studios.set(night, (studio = createStudio(this.renderer, innerWidth < 700 ? 512 : 1024, night)));
    return studio;
  }

  /** Ночью тёмная студия с софтбоксами, днём белая комната. Дневную строим при первом включении. */
  setNight(night: boolean): void {
    if (night === this.night) return;
    this.night = night;
    this.studio = this.studioFor(night);
    this.scene.environment = this.studio.env;
    setShade(night ? 1 : DAY_SHADE);
    this.cache.forEach((promise) => void promise.then((piece) => this.light(piece)).catch(() => undefined));
    this.views.forEach((view) => view.relit());
  }

  /** Камни считают свет сами, им нужна карта текущей студии. */
  private light(piece: Loaded): void {
    for (const { material } of piece.gems) (material as THREE.ShaderMaterial).uniforms.uEnv.value = this.studio.cube;
    this.wake();
  }

  /** Доля засветов: на белом фоне ореол не виден и только съедает форму. */
  get glow(): number {
    return this.night ? 1 : 0.25;
  }

  get dark(): boolean {
    return this.night;
  }

  get environment(): THREE.Texture | null {
    return this.scene.environment;
  }

  /** Проверка поверхности смотрится без засветов и размытия. */
  get sharp(): boolean {
    return this.finish === "zebra";
  }

  add(view: View): void {
    this.views.add(view);
  }

  remove(view: View): void {
    this.views.delete(view);
  }

  wake(): void {
    this.views.forEach((view) => view.wake());
  }

  /** Рисует кадр и копирует его на экран. Размер у экранов обычно один, поэтому буферы пересоздаются редко. */
  paint(target: CanvasRenderingContext2D, scene: THREE.Scene, camera: THREE.PerspectiveCamera, photo: number, focus?: Focus): void {
    const { width, height } = target.canvas;
    if (this.canvas.width !== width || this.canvas.height !== height) this.renderer.setSize(width, height, false);
    this.lens.render(this.renderer, scene, camera, photo, this.glow, focus);
    target.clearRect(0, 0, width, height);
    target.drawImage(this.canvas, 0, 0);
  }

  /** Слабый телефон: после серии медленных кадров снижаем чёткость, а не плавность. */
  adapt(ms: number): void {
    this.slow = ms > 40 && ms < 400 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow < 20 || this.ratio <= 1) return;
    this.slow = 0;
    this.ratio = Math.max(1, this.ratio * 0.75);
    this.views.forEach((view) => view.resize());
  }

  setFinish(finish: FinishId): void {
    this.finish = finish;
    this.views.forEach((view) => view.dressed());
  }

  setEnamel(enamel: EnamelId): void {
    this.enamel = enamel;
    this.views.forEach((view) => view.dressed());
  }

  /** Под полосой загрузки скачиваем и разбираем все изделия: дальше они открываются сразу. onProgress получает долю от 0 до 1. */
  async preload(models: { url: string; seats?: number[][]; stones?: SetStone[]; worn?: Wear; pair?: Pair }[], onProgress: (part: number) => void): Promise<void> {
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
    for (const { url, seats, stones, worn, pair } of models) {
      if (this.disposed) return;
      await this.wanted?.catch(() => undefined);
      await idle();
      const loaded = await this.load(url, seats, stones, worn, pair).catch(() => undefined);
      for (const gem of loaded?.gems ?? []) if (!this.disposed) await this.compile(gem);
      parsed++;
      tell();
    }
    await this.warmFinishes();
    await forgetOld(models.map(({ url }) => url)).catch(() => undefined);
  }

  /** Шейдер зависит от того, куда рисуем, поэтому готовим его для кадра объектива, а не для экрана. */
  compile(object: THREE.Object3D): Promise<THREE.Object3D> {
    this.renderer.setRenderTarget(this.lens.target);
    const ready = this.renderer.compileAsync(object, this.camera, this.scene);
    this.renderer.setRenderTarget(null);
    return ready;
  }

  /** Материалы, которые ещё не выбирали: первое нажатие на них тоже должно быть мгновенным. */
  private async warmFinishes(): Promise<void> {
    const metal = [...this.views].find((view) => view.metal)?.metal;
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

  load(url: string, seats?: number[][], stones?: SetStone[], worn: Wear = false, pair?: Pair): Promise<Loaded> {
    const cached = this.cache.get(url);
    if (cached) return cached;
    const promise = this.file(url).then((file) => this.loader.parseAsync(file, "")).then(async (gltf) => {
      const rock = hasMaterial(gltf.scene, "glass") || hasMaterial(gltf.scene, "facet-quartz") ? await this.photo("quartz") : null;
      if (worn === "satin") this.scratches = await this.photo("scratches");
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
          if (kind.startsWith("facet-quartz") && rock) {
            const crystal = new THREE.Mesh(geometry, createCrystal(geometry, this.studio.cube, rock, true));
            crystal.userData.ownColor = true;
            gems.push(crystal);
            group.add(crystal);
            return;
          }
          const cut = new THREE.Mesh(geometry, createGemMaterial(extractPlanes(geometry), this.studio.cube));
          const ruby = kind.startsWith("facet-red");
          cut.material.uniforms.uIor.value = ruby ? RUBY.ior : STONE.ior;
          cut.material.uniforms.uDispersion.value = ruby ? 0.008 : STONE.dispersion;
          const size = geometry.boundingBox!.getSize(new THREE.Vector3());
          const depth = 1.6 * Math.min(size.x, size.y);
          cut.material.uniforms.uAbsorb.value.set(...(ruby ? RUBY.tone.map((part) => -Math.log(part) / depth) : STONE.absorb));
          cut.userData.ownColor = true;
          gems.push(cut);
          group.add(cut);
          return;
        }
        const mesh = kind === "gem" && seats ? scatter(geometry, seats) : new THREE.Mesh(geometry);
        if (kind === "gem") mesh.material = createGemMaterial(extractPlanes(geometry), this.studio.cube);
        ({ gem: gems, gold, enamel, glass: gems, pearl: inlay, silicone: inlay, clear: inlay, rock: inlay, opal: inlay }[kind] ?? metal).push(mesh);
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
        if (kind === "clear") mesh.material = underLamp(createClear());
        group.add(mesh);
      });
      if (pair) [metal, gold, gems, enamel, inlay].forEach((list) => list.push(...second(list, pair, group)));
      const radius = reach(group);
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
    if (!material) {
      const bare = worn === "satin" && this.scratches ? createSatin(id, this.scratches) : worn ? createWorn(id) : createFinish(id);
      this.finishes.set(key, (material = underLamp(bare)));
    }
    return material;
  }

  dress(piece: Loaded): void {
    this.light(piece);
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

  dispose(): void {
    this.disposed = true;
    setDawn(1, this.night);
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
    this.studios.forEach((studio) => studio.dispose());
    this.photos.forEach((photo) => void photo.then((texture) => texture.dispose()).catch(() => undefined));
    this.renderer.dispose();
  }
}
