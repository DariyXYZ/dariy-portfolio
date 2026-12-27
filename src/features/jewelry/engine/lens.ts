import * as THREE from "three";

/** Изделие вписано в сферу радиусом 1: резко всё, что ближе SHARP к плоскости FOCUS, дальше размытие растёт до полного. */
const FOCUS = 0.42;
const SHARP = 0.34;
const FALLOFF = 1.15;
/** Наибольший радиус размытия, доля высоты кадра. */
const BLUR = 0.0085;

/** Небольшая глубина резкости, как при макросъёмке. Фон кадра прозрачный, он остаётся от страницы. */
export class Lens {
  readonly target: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly quad: THREE.Mesh;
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
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D uFrame, uDepth; uniform vec2 uPixel; uniform float uNear, uFar, uFocus, uRadius; varying vec2 vUv;
        float range(vec2 uv){ float d = texture2D(uDepth, uv).r; return uNear * uFar / (uFar - d * (uFar - uNear)); }
        float spread(float z){ return uRadius * smoothstep(0.0, 1.0, (abs(z - uFocus) - ${SHARP.toFixed(2)}) / ${FALLOFF.toFixed(2)}); }
        void main(){
          float here = range(vUv), own = spread(here);
          vec4 sum = texture2D(uFrame, vUv); float total = 1.0;
          if (uRadius > 0.3) for (int i = 0; i < SAMPLES; i++) {
            float r = sqrt((float(i) + 0.5) / float(SAMPLES)) * uRadius, a = float(i) * 2.39996;
            vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPixel;
            float z = range(uv), size = spread(z);
            /* То, что позади точки, не наплывает на неё сильнее, чем размыта она сама. */
            if (z > here) size = min(size, own * 2.0);
            /* Очень яркие блики ограничиваем, иначе они рассыпаются точками. */
            vec4 c = texture2D(uFrame, uv); c.rgb = min(c.rgb, vec3(3.0));
            float w = smoothstep(r - 0.7, r + 0.7, size);
            sum += mix(sum / total, c, w); total += 1.0;
          }
          sum /= total;
          gl_FragColor = vec4(sum.rgb / max(sum.a, 1e-4), sum.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb *= gl_FragColor.a;
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  /** blur: false — весь кадр резкий, нужно полосам «Зебра». */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, blur = true): void {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (this.target.width !== size.x || this.target.height !== size.y) this.target.setSize(size.x, size.y);
    const u = this.material.uniforms;
    u.uPixel.value.set(1 / size.x, 1 / size.y);
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    u.uFocus.value = camera.position.z - FOCUS;
    u.uRadius.value = blur ? BLUR * Math.min(size.x, size.y) : 0;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.flat);
  }

  dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}
