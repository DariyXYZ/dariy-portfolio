import * as THREE from "three";
import type { PiecePose, SetStone, Wear } from "../types";
import { focusAt, lensAt, setDawn } from "./dawn";
import type { Loaded, View, Workshop } from "./workshop";

const FOV = 22;
const AIR = 1.07; // воздух вокруг изделия: столько радиусов помещается от центра до края кадра
const CLOSE_TIME = 1.1; // с, подход камеры к детали
const GAP = 16; // px, от края детали до середины плюса
const NEAR = 0.6; // какую часть кадра занимает деталь вблизи
const EDGE = 0.96; // дальше этой доли кадра изделие с fit больше 1 не выходит
const SCROLL_SLOPE = 0.47; // тангенс 25°: отвеснее — прокрутка страницы

/** Обычный въезд изделия и медленный, при входе на страницу. */
const ENTRY = { from: -1.1, time: 0.9, zoom: 0.12, ease: (t: number) => Math.pow(1 - t, 3) };
/** Ночью свет открывается за light секунд, днём фокус проходит изделие за focus секунд, а поворот всё это время тормозит и сходит на нет позже, без заметной остановки. */
const DAWN = { from: 0.95, time: 14, light: 5, focus: 5.6, zoom: 0, ease: (t: number) => Math.pow(1 - t, 4) };

/** Точки по всему изделию вместе с кастами, не больше заданного числа. */
function sample({ metal, gold }: Loaded, count: number): THREE.Vector3[] {
  const all = [...metal, ...gold].map(({ geometry }) => geometry.getAttribute("position"));
  const step = Math.ceil(all.reduce((sum, points) => sum + points.count, 0) / count);
  return all.flatMap((points) => Array.from({ length: Math.floor(points.count / step) }, (_, i) => new THREE.Vector3().fromBufferAttribute(points, i * step)));
}

/** Экран с одним изделием: ракурс, вращение, подход к детали. */
export class JewelryViewer implements View {
  private readonly context: CanvasRenderingContext2D;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  private current: Loaded | null = null;
  private pose: PiecePose = { rotation: [0, 0, 0] };
  private request = 0;

  private frame = 0;
  private last = 0;
  private visible = false;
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
  /** Точки детали: по ним видно, где её край на экране. */
  private outline: THREE.Vector3[] = [];
  /** Точки всего изделия, когда оно крупнее обычного: по ним камера следит, чтобы ничего не вышло за край. */
  private limits: THREE.Vector3[] = [];
  /** Редкие точки изделия: по ним фокус при входе находит самую дальнюю. */
  private depths: THREE.Vector3[] = [];
  private turned = 0;
  private observers: { disconnect: () => void }[] = [];

  constructor(private readonly canvas: HTMLCanvasElement, private readonly shop: Workshop) {
    this.context = canvas.getContext("2d")!;
    this.scene.environment = shop.environment;

    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onUp);
    canvas.addEventListener("touchstart", this.onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", this.onTouchMove, { passive: false });
    canvas.addEventListener("dblclick", this.reset);

    /* Новый размер стирает холст: рисуем в том же кадре, иначе изделие мигает. */
    const resize = new ResizeObserver(() => {
      this.resize();
      cancelAnimationFrame(this.frame);
      this.tick(performance.now());
    });
    resize.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      /* Страницу пролистнули, не дождавшись рассвета: свет общий, остальным экранам он нужен целиком. */
      if (!this.visible) this.daylight();
      this.wake();
    });
    intersection.observe(canvas);
    this.observers.push(resize, intersection);
    this.resize();
    shop.add(this);
  }

  async setPiece(url: string, pose: PiecePose, seats?: number[][], stones?: SetStone[], worn?: Wear, keepView = false): Promise<void> {
    const request = ++this.request;
    const loading = this.shop.load(url, seats, stones, worn, pose.pair);
    this.shop.wanted = loading;
    const next = await loading;
    if (this.disposed || request !== this.request || next === this.current) return;
    /* Шейдеры готовим до показа: прежнее изделие остаётся на экране и не замирает. */
    this.shop.dress(next);
    await this.shop.compile(next.group);
    if (this.disposed || request !== this.request) return;
    /* Другая версия того же изделия встаёт в том же повороте: так видно, что именно изменилось. */
    const view = keepView ? this.current?.group.quaternion.clone() : undefined;
    if (this.current) this.scene.remove(this.current.group);
    this.current = next;
    this.pose = pose;
    this.outline = this.trace(next);
    this.limits = (pose.fit ?? 1) > 1 ? sample(next, 1500) : [];
    this.depths = sample(next, 400);
    this.close = 0;
    this.closing = false;
    this.shop.dress(next); // пока готовились шейдеры, металл могли сменить
    this.scene.add(next.group);
    if (view) {
      next.group.quaternion.copy(view);
      this.touchedAt = performance.now();
      this.wake();
      return;
    }
    this.daylight(); // выбрали другое изделие, не дождавшись рассвета: показываем его сразу при полном свете
    this.reset();
    this.touchedAt = performance.now();
    this.enter = this.still.matches ? 1 : 0;
    /* Изделие въезжает поворотом и останавливается ровно в своём ракурсе. */
    this.entry = ENTRY;
    this.turned = this.enter ? 0 : ENTRY.from;
    this.rotate(0, this.turned);
    this.wake();
  }

  /** Вход на страницу: ночью изделие выходит из темноты, днём сквозь размытое изделие проходит фокус, от дальнего замка к передней части. Всё это время оно поворачивается в свой ракурс. Один медленный поворот оставляем и при «уменьшить движение». */
  appear(): void {
    if (this.disposed || !this.visible) return; // открыли по ссылке на другую серию: там сразу полный свет
    this.dawn = 0;
    setDawn(0, this.shop.dark);
    this.reset();
    this.entry = DAWN;
    this.enter = 0;
    this.turned = DAWN.from;
    this.rotate(0, this.turned);
    this.wake();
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
    this.daylight();
    this.shop.remove(this);
    cancelAnimationFrame(this.frame);
    this.observers.forEach((o) => o.disconnect());
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onUp);
    this.canvas.removeEventListener("touchstart", this.onTouchStart);
    this.canvas.removeEventListener("touchmove", this.onTouchMove);
    this.canvas.removeEventListener("dblclick", this.reset);
  }

  get metal(): THREE.Mesh | undefined {
    return this.current?.metal[0];
  }

  /** Сменился материал: одевает изделие заново. */
  dressed(): void {
    if (this.current) this.shop.dress(this.current);
    this.wake();
  }

  /** Сменился свет студии. */
  relit(): void {
    this.daylight(); // свет сменили посреди входа: у дня и ночи он разный, сразу показываем итог
    this.scene.environment = this.shop.environment;
    this.wake();
  }

  /** К чему подходит камера: деталь из данных изделия или его эмаль. */
  private get detail(): THREE.Sphere | null {
    const { detail } = this.pose;
    return detail ? new THREE.Sphere(new THREE.Vector3(detail[0], detail[1], detail[2]), detail[3]) : (this.current?.detail ?? null);
  }

  private daylight(): void {
    if (this.dawn === 1) return;
    this.dawn = 1;
    setDawn(1, this.shop.dark);
    this.shop.wake();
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

  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.canvas.width = Math.round(w * this.shop.ratio);
    this.canvas.height = Math.round(h * this.shop.ratio);
    this.camera.aspect = w / h;
    this.wake();
  }

  wake(): void {
    if (this.disposed || this.frame || !this.visible) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Точка изделия с учётом поворота и масштаба, без сдвига. */
  private place(point: THREE.Vector3): THREE.Vector3 {
    const { group } = this.current!;
    return point.clone().multiply(group.scale).applyQuaternion(group.quaternion);
  }

  /** Точки поверхности внутри сферы детали, не больше полутора тысяч. */
  private trace({ metal, outline }: Loaded): THREE.Vector3[] {
    if (!this.pose.detail) return outline;
    const { detail } = this;
    const inside = metal.flatMap(({ geometry }) => {
      const points = geometry.getAttribute("position");
      return Array.from({ length: points.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(points, i)).filter((point) => detail!.containsPoint(point));
    });
    const step = Math.ceil(inside.length / 1500);
    return inside.filter((_, i) => i % step === 0);
  }

  /** С какого расстояния видны все точки изделия в нынешнем повороте. */
  private distance(tall: number): number {
    const { group } = this.current!;
    const high = Math.tan(tall) * EDGE;
    const wide = high * this.camera.aspect;
    return this.limits.reduce((far, point) => {
      const { x, y, z } = this.place(point).add(group.position);
      return Math.max(far, z + Math.abs(x) / wide, z + Math.abs(y) / high);
    }, 0);
  }

  /** Плоскость резкости: при дневном входе она едет сквозь изделие, в остальное время стоит на месте. */
  private get focus() {
    if (this.dawn === 1 || this.shop.dark || !this.current) return undefined;
    const { z } = this.current.group.position;
    return focusAt(this.dawn, this.depths.reduce((back, point) => Math.min(back, this.place(point).z + z), Infinity));
  }

  private placeMarker(): void {
    const { marker, current, canvas } = this;
    if (!marker || !current || !this.outline.length) return;
    /* Плюс стоит на середине высоты детали, вплотную к её краю именно на этой высоте: шипы и углы выше и ниже его не отодвигают. */
    const points = this.outline.map((point) => point.clone().applyMatrix4(current.group.matrixWorld).project(this.camera));
    const top = Math.max(...points.map((p) => p.y));
    const bottom = Math.min(...points.map((p) => p.y));
    const middle = (top + bottom) / 2;
    const belt = points.filter((p) => Math.abs(p.y - middle) < (top - bottom) * 0.12);
    const right = Math.max(...(belt.length ? belt : points).map((p) => p.x));
    const edge = 24;
    const x = THREE.MathUtils.clamp(((right + 1) / 2) * canvas.clientWidth + GAP, edge, canvas.clientWidth - edge);
    const y = THREE.MathUtils.clamp(((1 - middle) / 2) * canvas.clientHeight, edge, canvas.clientHeight - edge);
    marker.style.transform = `translate(${canvas.offsetLeft + x}px, ${canvas.offsetTop + y}px) translate(-50%, -50%)`;
  }

  private tick = (now: number): void => {
    this.frame = 0;
    this.shop.adapt(now - this.last);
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
      this.dawn = Math.min(1, this.dawn + dt / (this.shop.dark ? DAWN.light : DAWN.focus));
      setDawn(this.dawn, this.shop.dark);
      this.shop.wake();
      moving = true;
    }

    if (this.close !== Number(this.closing)) {
      this.close = THREE.MathUtils.clamp(this.close + ((this.closing ? 1 : -1) * dt) / CLOSE_TIME, 0, 1);
      moving = true;
    }

    const scale = 1 - this.entry.ease(this.enter) * this.entry.zoom;
    current.group.scale.setScalar(scale / current.radius);
    /* Радиус 1 это самая дальняя точка изделия. Вписываем её в меньшую сторону кадра: как ни поверни, за край ничего не выйдет. */
    const tall = THREE.MathUtils.degToRad(FOV / 2);
    const half = Math.min(tall, Math.atan(Math.tan(tall) * this.camera.aspect));
    const fit = this.pose.fit ?? 1;
    const { detail } = this;
    let zoom = fit;
    current.group.position.copy(this.offset);
    if (this.pose.center) current.group.position.sub(this.place(new THREE.Vector3(...this.pose.center)));
    if (detail && this.close > 0) {
      const ease = THREE.MathUtils.smootherstep(this.close, 0, 1);
      zoom *= Math.pow(((this.pose.near ?? NEAR) * current.radius) / detail.radius / fit, ease);
      /* Сдвиг делим на увеличение: деталь идёт к центру экрана ровно, а не вылетает за край. */
      const shift = 1 - ((1 - ease) * fit) / zoom;
      current.group.position.sub(this.place(detail.center).multiplyScalar(shift));
    }
    this.camera.position.set(0, 0, Math.max(AIR / (Math.sin(half) * zoom), this.distance(tall)));
    this.camera.updateProjectionMatrix();
    current.group.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    current.gems.forEach((m) =>
      (m.material as THREE.ShaderMaterial).uniforms.uEye.value
        .copy(this.camera.position)
        .applyMatrix4(m.matrixWorld.clone().invert()),
    );
    this.placeMarker();
    this.shop.paint(this.context, this.scene, this.camera, this.shop.sharp ? 0 : lensAt(this.dawn, this.shop.dark), this.focus);
    if (moving && this.visible && !this.frame) this.frame = requestAnimationFrame(this.tick);
  };
}
