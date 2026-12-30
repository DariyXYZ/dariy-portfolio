import * as THREE from "three";

/** Изделие вписано в сферу радиусом 1: резко всё, что ближе SHARP к плоскости FOCUS, дальше размытие растёт до полного. */
const FOCUS = 0.42;
const SHARP = 0.34;
const FALLOFF = 1.15;
/** Наибольший радиус размытия, доля высоты кадра. */
const BLUR = 0.0085;

/** Засвет вокруг ярких граней: с какой яркости начинается, сила и во сколько раз уменьшен каждый слой, от узкого ореола к широкому. */
const GLOW_FROM = 1.25;
const GLOW = 2.2;
const LAYERS = [4, 8, 16, 32];

/** Хроматическая аберрация на бликах: насколько красный и синий расходятся у края кадра, доля расстояния до центра. */
const FRINGE = 0.003;

const VERTEX = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms, vertexShader: VERTEX, fragmentShader });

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
        uHalo: { value: this.layers.map(([layer]) => layer.texture) },
      },
      vertexShader: VERTEX,
      fragmentShader: `
        uniform sampler2D uFrame, uDepth; uniform vec2 uPixel; uniform float uNear, uFar, uFocus, uRadius, uGlow, uFringe; uniform sampler2D uHalo[4]; varying vec2 vUv;
        float range(vec2 uv){ float d = texture2D(uDepth, uv).r; return uNear * uFar / (uFar - d * (uFar - uNear)); }
        float spread(float z){ return uRadius * smoothstep(0.0, 1.0, (abs(z - uFocus) - ${SHARP.toFixed(2)}) / ${FALLOFF.toFixed(2)}); }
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

  /** photo — доля засветов, размытия и каймы. 0 — кадр резкий и чистый: нужно полосам «Зебра» и контуру при входе. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, photo = 1, glow = 1): void {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (this.target.width !== size.x || this.target.height !== size.y) {
      this.target.setSize(size.x, size.y);
      this.layers.forEach((pair, i) => pair.forEach((t) => t.setSize(Math.ceil(size.x / LAYERS[i]), Math.ceil(size.y / LAYERS[i]))));
    }
    const u = this.material.uniforms;
    u.uPixel.value.set(1 / size.x, 1 / size.y);
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    u.uFocus.value = camera.position.z - FOCUS;
    u.uGlow.value = GLOW * photo * glow;
    u.uFringe.value = FRINGE * photo * glow; // на белом фоне кайма заметнее, днём её почти нет
    u.uRadius.value = BLUR * Math.min(size.x, size.y) * photo;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    if (photo > 0) this.halo(renderer);
    this.quad.material = this.material;
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.flat);
  }

  dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.layers.flat().forEach((t) => t.dispose());
    [this.material, this.bright, this.soft].forEach((m) => m.dispose());
    this.quad.geometry.dispose();
  }
}
