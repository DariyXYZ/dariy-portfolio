import * as THREE from "three";
import type { Focus } from "./dawn";

/** Изделие вписано в сферу радиусом 1: резко всё, что ближе SHARP к плоскости FRONT, дальше размытие растёт до полного. */
export const FRONT = 0.42;
const SHARP = 0.34;
const FALLOFF = 1.15;
/** Наибольший радиус размытия, доля высоты кадра. */
const BLUR = 0.0085;
/** При входе днём размытие растёт ровно с расстоянием до фокуса, без резкой зоны и без границы: slope — прирост радиуса на единицу глубины, blur — предел. */
const WIDE = { slope: 0.022, blur: 0.075 };

/** Засвет вокруг ярких граней: с какой яркости начинается, сила и во сколько раз уменьшен каждый слой, от узкого ореола к широкому. */
const GLOW_FROM = 1.25;
const GLOW = 2.2;
const LAYERS = [4, 8, 16, 32];

/** Хроматическая аберрация на бликах: насколько красный и синий расходятся у края кадра, доля расстояния до центра. */
const FRINGE = 0.003;

/** Обычный кадр: резкость на передней части, размытие слабое. */
const REST: Focus = { z: FRONT, wide: 0, reach: 0 };

/** Радиус размытия на глубине z: обычный кадр плюс ровный градиент входа. */
const SPREAD = `uniform float uRest, uSlope;
    float spread(float z){ float d = abs(z - uFocus); return min(uRadius, uRest * smoothstep(0.0, 1.0, (d - ${SHARP.toFixed(2)}) / ${FALLOFF.toFixed(2)}) + uSlope * d); }`;

const VERTEX = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, twoLayers = false) =>
  new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms, vertexShader: VERTEX, fragmentShader, ...(twoLayers && { glslVersion: THREE.GLSL3 }) });

/** Небольшая глубина резкости, как при макросъёмке, засветы и цветная кайма на бликах. Фон кадра прозрачный, он остаётся от страницы. */
export class Lens {
  readonly target: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly quad: THREE.Mesh;
  /** Из кадра берём только то, что ярче порога. */
  private readonly bright = pass(
    `uniform sampler2D uFrame; uniform vec2 uStep; varying vec2 vUv;
    vec3 take(vec2 o){ vec3 c = clamp(texture2D(uFrame, vUv + o * uStep).rgb, 0.0, 6.0); float l = max(c.r, max(c.g, c.b)); return c * max(l - ${GLOW_FROM.toFixed(2)}, 0.0) / max(l, 1e-4); }
    void main(){ gl_FragColor = vec4((take(vec2(-1.0, -1.0)) + take(vec2(1.0, -1.0)) + take(vec2(-1.0, 1.0)) + take(vec2(1.0, 1.0))) * 0.25, 1.0); }`,
    { uFrame: { value: null }, uStep: { value: new THREE.Vector2() } },
  );
  private readonly soft = pass(
    `uniform sampler2D uFrame; uniform vec2 uStep; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.0); float t = 0.0;
      for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 12.0); c += texture2D(uFrame, vUv + float(i) * uStep).rgb * w; t += w; }
      gl_FragColor = vec4(c / t, 1.0); }`,
    { uFrame: { value: null }, uStep: { value: new THREE.Vector2() } },
  );
  /** Сильное размытие считаем в половину размера: сначала редкие точки по большому кругу, потом малый круг закрывает промежутки. Второй слой — где это размытие ложится поверх резкого. */
  private readonly haze = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, count: 2 }));
  private readonly spill = pass(
    `layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oMask;
    uniform sampler2D uFrame, uDepth; uniform vec2 uStep; uniform float uNear, uFar, uFocus, uRadius; in vec2 vUv;
    float range(vec2 uv){ float d = texture(uDepth, uv).r; return uNear * uFar / (uFar - d * (uFar - uNear)); }
    ${SPREAD}
    void main(){
      float here = range(vUv), own = spread(here), total = 1.0, over = 0.0, near = 0.0;
      vec4 sum = texture(uFrame, vUv); sum.rgb = min(sum.rgb, vec3(3.0));
      for (int i = 0; i < 56; i++) {
        float r = sqrt((float(i) + 0.5) / 56.0) * uRadius, a = float(i) * 2.39996;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uStep;
        float z = range(uv), full = spread(z), size = z > here ? min(full, own * 2.0) : full;
        vec4 c = texture(uFrame, uv); c.rgb = min(c.rgb, vec3(3.0));
        float w = smoothstep(r - 1.0, r + 1.0, size);
        sum += mix(sum / total, c, w); total += 1.0;
        over += w * c.a * smoothstep(1.0, 3.0, full);
        near = max(near, w * c.a * size);
      }
      oColor = sum / total;
      /* У самого изделия решает его размытие, у пустого фона только то, что на него наплыло. */
      float solid = texture(uFrame, vUv).a;
      /* Вторым числом передаём местный радиус: следующий проход сглаживает ровно настолько, насколько здесь размыто. */
      oMask = vec4(max(smoothstep(0.0, 0.2, over / 56.0), solid * smoothstep(1.0, 3.0, own)), mix(near, own, solid), 0.0, 1.0);
    }`,
    { uFrame: { value: null }, uDepth: { value: null }, uStep: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 100 }, uFocus: { value: 1 }, uRadius: { value: 0 }, uRest: { value: 0 }, uSlope: { value: 0 } },
    true,
  );
  private readonly fill = pass(
    `layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oMask;
    uniform sampler2D uFrame, uMask; uniform vec2 uStep; in vec2 vUv;
    void main(){
      vec4 c = texture(uFrame, vUv); vec2 local = texture(uMask, vUv).rg; float m = local.r, base = m, total = 1.0;
      for (int i = 0; i < 14; i++) {
        float r = sqrt((float(i) + 0.5) / 14.0) * local.g * 0.24, a = float(i) * 2.39996;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uStep;
        /* Резкое место размывать нельзя, и в размытое его тоже не подмешиваем. */
        float w = base * texture(uMask, uv).r;
        c += texture(uFrame, uv) * w; m += texture(uMask, uv).r * w; total += w;
      }
      oColor = c / total; oMask = vec4(m / total);
    }`,
    { uFrame: { value: null }, uMask: { value: null }, uStep: { value: new THREE.Vector2() } },
    true,
  );
  private readonly layers = LAYERS.map(() => [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })));
  private readonly scene = new THREE.Scene();
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(samples: number) {
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    this.material = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      defines: { SAMPLES: samples },
      uniforms: {
        uFrame: { value: this.target.texture },
        uDepth: { value: this.target.depthTexture },
        uPixel: { value: new THREE.Vector2() },
        uNear: { value: 0.1 },
        uFar: { value: 100 },
        uFocus: { value: 1 },
        uRadius: { value: 0 },
        uGlow: { value: 0 },
        uFringe: { value: 0 },
        uRest: { value: 0 },
        uSlope: { value: 0 },
        uWide: { value: 0 },
        uHaze: { value: this.haze[1].textures[0] },
        uMask: { value: this.haze[1].textures[1] },
        uHalo: { value: this.layers.map(([layer]) => layer.texture) },
      },
      vertexShader: VERTEX,
      fragmentShader: `
        uniform sampler2D uFrame, uDepth; uniform vec2 uPixel; uniform float uNear, uFar, uFocus, uRadius, uGlow, uFringe, uWide; uniform sampler2D uHalo[4], uHaze, uMask; varying vec2 vUv;
        float range(vec2 uv){ float d = texture2D(uDepth, uv).r; return uNear * uFar / (uFar - d * (uFar - uNear)); }
        ${SPREAD}
        /* Красный берём чуть дальше от центра, синий чуть ближе, и только в свету: тени и контур остаются без каймы. */
        vec4 take(vec2 uv){
          vec2 away = (uv - 0.5) * uFringe;
          vec4 c = texture2D(uFrame, uv), r = texture2D(uFrame, uv + away), b = texture2D(uFrame, uv - away);
          float lit = smoothstep(0.9, 2.0, max(c.g, max(r.r, b.b))) * r.a * b.a * c.a;
          return vec4(mix(c.r, r.r, lit), c.g, mix(c.b, b.b, lit), c.a);
        }
        void main(){
          float here = range(vUv), own = spread(here);
          vec4 sum = take(vUv); float total = 1.0;
          if (uRadius > 0.3) for (int i = 0; i < SAMPLES; i++) {
            float r = sqrt((float(i) + 0.5) / float(SAMPLES)) * uRadius, a = float(i) * 2.39996;
            vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPixel;
            float z = range(uv), size = spread(z);
            /* То, что позади точки, не наплывает на неё сильнее, чем размыта она сама. */
            if (z > here) size = min(size, own * 2.0);
            /* Очень яркие блики ограничиваем, иначе они рассыпаются точками. */
            vec4 c = take(uv); c.rgb = min(c.rgb, vec3(3.0));
            float w = smoothstep(r - 0.7, r + 0.7, size);
            sum += mix(sum / total, c, w); total += 1.0;
          }
          sum /= total;
          if (uWide > 0.0) sum = mix(sum, texture2D(uHaze, vUv), uWide * texture2D(uMask, vUv).r);
          gl_FragColor = vec4(sum.rgb / max(sum.a, 1e-4), sum.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb *= gl_FragColor.a;
          /* Засвет ложится поверх, как в объективе, и выходит за контур изделия на фон. */
          vec3 halo = texture2D(uHalo[0], vUv).rgb * 0.35 + texture2D(uHalo[1], vUv).rgb * 0.35 + texture2D(uHalo[2], vUv).rgb * 0.4 + texture2D(uHalo[3], vUv).rgb * 0.4;
          /* Светятся грани и мелкие блики. Большая светлая плоскость сама себя гасит, иначе она выгорает целиком. */
          vec3 wide = texture2D(uHalo[3], vUv).rgb;
          halo /= 1.0 + 10.0 * max(wide.r, max(wide.g, wide.b));
          halo = 1.0 - exp(-halo * uGlow);
          float veil = max(halo.r, max(halo.g, halo.b));
          gl_FragColor = vec4(gl_FragColor.rgb * (1.0 - veil) + halo, gl_FragColor.a * (1.0 - veil) + veil);
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  private run(renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial, from: THREE.Texture, step: [number, number], to: THREE.WebGLRenderTarget): void {
    material.uniforms.uFrame.value = from;
    material.uniforms.uStep.value.set(...step);
    this.quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(this.scene, this.flat);
  }

  /** Каждый следующий слой берёт предыдущий, поэтому широкий ореол почти ничего не стоит. */
  private halo(renderer: THREE.WebGLRenderer): void {
    let from: THREE.WebGLRenderTarget = this.target;
    this.layers.forEach(([a, b], i) => {
      if (i === 0) this.run(renderer, this.bright, from.texture, [1 / from.width, 1 / from.height], b);
      else this.run(renderer, this.soft, from.texture, [0, 0], b);
      this.run(renderer, this.soft, b.texture, [1 / b.width, 0], a);
      this.run(renderer, this.soft, a.texture, [0, 1 / a.height], b);
      this.run(renderer, this.soft, b.texture, [0, 0], a);
      from = a;
    });
  }

  /** Размытие входа: два прохода в половину размера, только пока фокус едет. */
  private blur(renderer: THREE.WebGLRenderer, size: THREE.Vector2, radius: number): void {
    const [first, second] = this.haze;
    if (first.width !== Math.ceil(size.x / 2) || first.height !== Math.ceil(size.y / 2)) this.haze.forEach((t) => t.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2)));
    const step: [number, number] = [1 / first.width, 1 / first.height];
    const { near, far } = { near: this.material.uniforms.uNear.value, far: this.material.uniforms.uFar.value };
    const u = this.spill.uniforms;
    u.uDepth.value = this.target.depthTexture;
    u.uNear.value = near;
    u.uFar.value = far;
    u.uFocus.value = this.material.uniforms.uFocus.value;
    u.uRadius.value = radius / 2;
    u.uRest.value = this.material.uniforms.uRest.value / 2;
    u.uSlope.value = this.material.uniforms.uSlope.value / 2;
    this.run(renderer, this.spill, this.target.texture, step, first);
    this.fill.uniforms.uMask.value = first.textures[1];
    this.run(renderer, this.fill, first.textures[0], step, second);
  }

  /** photo — доля засветов, размытия и каймы. 0 — кадр резкий и чистый: нужно полосам «Зебра» и контуру при входе. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, photo = 1, glow = 1, focus: Focus = REST): void {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (this.target.width !== size.x || this.target.height !== size.y) {
      this.target.setSize(size.x, size.y);
      this.layers.forEach((pair, i) => pair.forEach((t) => t.setSize(Math.ceil(size.x / LAYERS[i]), Math.ceil(size.y / LAYERS[i]))));
    }
    const u = this.material.uniforms;
    u.uPixel.value.set(1 / size.x, 1 / size.y);
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    u.uFocus.value = camera.position.z - focus.z;
    u.uGlow.value = GLOW * photo * glow * (1 - focus.wide); // засвет берёт резкий кадр и выдал бы форму раньше времени
    u.uFringe.value = FRINGE * photo * glow; // на белом фоне кайма заметнее, днём её почти нет
    const side = Math.min(size.x, size.y);
    u.uRadius.value = BLUR * side * photo;
    u.uRest.value = u.uRadius.value * (1 - focus.wide);
    u.uSlope.value = WIDE.slope * side * focus.wide;
    u.uWide.value = Math.min(1, focus.wide * 4);
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    /* Круг берём не шире, чем нужно самой далёкой от фокуса точке: иначе точек на него не хватает и видны полосы. */
    if (focus.wide > 0) this.blur(renderer, size, Math.min(WIDE.blur * side, u.uRest.value + u.uSlope.value * focus.reach));
    if (photo > 0) this.halo(renderer);
    this.quad.material = this.material;
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.flat);
  }

  dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    [...this.layers.flat(), ...this.haze].forEach((t) => t.dispose());
    [this.material, this.spill, this.fill, this.bright, this.soft].forEach((m) => m.dispose());
    this.quad.geometry.dispose();
  }
}
