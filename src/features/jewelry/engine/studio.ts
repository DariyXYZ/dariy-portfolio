import * as THREE from "three";

type Box = { size: [number, number]; at: [number, number, number]; power: number };
type Rgb = [number, number, number];
/** Купол плавно идёт от цвета снизу к цвету сверху, на нём висят софтбоксы и флаги. */
type Setup = { floor: Rgb; ceiling: Rgb; blur: number; ink?: boolean; boxes: Box[] };

/**
 * Свет по фото-референсу: серая комната в тон фону, большое окно слева сверху и узкая полоса справа.
 * Чёрные флаги дают глубокие тёмные отражения рядом с белыми бликами, на этом и держится вид жидкого серебра.
 */
const NEUTRAL: Setup = {
  floor: [0.16, 0.176, 0.174],
  ceiling: [0.7, 0.745, 0.74],
  blur: 1.1,
  boxes: [
    { size: [8, 4.6], at: [-3.5, 9, 2.4], power: 6 },
    { size: [4, 10], at: [-8.8, 1.5, 3], power: 5.5 },
    { size: [2.2, 10], at: [7.4, 1.5, 5.6], power: 6 },
    { size: [2.6, 1.8], at: [2.6, 5, 8.2], power: 3.4 },
    { size: [7, 2], at: [2, -8, 4], power: 1.8 },
    { size: [4, 4], at: [-4, 5, -9], power: 3.5 },
    { size: [2.6, 12], at: [-5.2, -1, 8], power: 0.008 },
    { size: [2.2, 10], at: [4.2, -1.5, 8.6], power: 0.01 },
    { size: [5, 11], at: [9.4, -2, 1.5], power: 0.015 },
    { size: [11, 2.6], at: [0, -5, 8], power: 0.02 },
    { size: [8, 8], at: [3, 1, -9.5], power: 0.03 },
  ],
};

/**
 * Дневной свет, как на каталожных фото полированного серебра: почти белая комната и в ней чёрные изогнутые ленты с чётким краем.
 * Лента отражается в металле каплей или серпом рядом с белым бликом, отсюда вид зеркала. Сами ленты рисует INK.
 */
const DAY: Setup = {
  floor: [0.98, 0.99, 1.01],
  ceiling: [1.5, 1.515, 1.54],
  blur: 0.5,
  ink: true,
  boxes: [
    { size: [8, 5], at: [-3.5, 9, 3], power: 3.4 },
    { size: [3.4, 10], at: [-8.6, 2, 4], power: 2.8 },
    { size: [2.2, 10], at: [7.4, 2, 5.6], power: 3.2 },
    { size: [15, 9], at: [0, -2, -9.5], power: 0.05 },
  ],
};

/** Чёрные ленты: полосы уровня плавного поля, ширина у каждой гуляет, поэтому концы сходят на нет. Прямо перед изделием чисто: плоская грань не должна чернеть целиком. */
const INK = `
  float ribbon(float field, float width, float edge){ return 1.0 - smoothstep(width - edge, width + edge, abs(field)); }
  vec3 ink(vec3 d, vec3 light){
    vec3 q = d + 0.34 * sin(d.yzx * 2.7 + vec3(0.4, 1.9, 3.1)) + 0.13 * sin(d.zxy * 6.1 + vec3(2.2, 0.3, 4.4));
    float soft = 0.5 + 0.5 * sin(2.6 * q.x - 1.7 * q.y + 2.1 * q.z + 0.8);
    light *= mix(0.74, 1.1, smoothstep(0.15, 0.85, soft));
    float field = q.x * 0.9 + 0.55 * sin(q.y * 2.3 + 0.7) - 0.25 * q.z;
    float open = smoothstep(0.985, 0.9, d.z);
    float a = ribbon(field - 0.52, 0.17 * (0.4 + sin(q.y * 3.1 + 1.2)), 0.012);
    float b = ribbon(field + 0.62, 0.15 * (0.35 + sin(q.y * 2.7 - 0.9)), 0.012);
    float c = ribbon(q.y + 0.42 + 0.22 * sin(q.x * 3.3), 0.12 * (0.45 + sin(q.x * 2.9 + 2.4)), 0.012);
    return mix(light, vec3(0.012), max(a, max(b, c)) * open);
  }`;

export type Studio = { cube: THREE.CubeTexture; env: THREE.Texture; dispose: () => void };

function shoot(renderer: THREE.WebGLRenderer, size: number, setup: Setup) {
  const scene = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];

  const domeGeometry = new THREE.SphereGeometry(20, 48, 32);
  const domeMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uFloor: { value: setup.floor }, uCeiling: { value: setup.ceiling } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uFloor; uniform vec3 uCeiling; varying vec3 vDir;
      ${setup.ink ? INK : "vec3 ink(vec3 d, vec3 light){ return light; }"}
      void main(){ vec3 d = normalize(vDir); gl_FragColor = vec4(ink(d, mix(uFloor, uCeiling, smoothstep(-0.8, 0.8, d.y))), 1.0); }`,
  });
  scene.add(new THREE.Mesh(domeGeometry, domeMaterial));
  disposables.push(domeGeometry, domeMaterial);

  for (const { size: [w, h], at, power } of setup.boxes) {
    const geometry = new THREE.PlaneGeometry(w, h);
    /* Край мягкий: у настоящего софтбокса блик не обрывается линией. */
    const material = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: { uPower: { value: power }, uBlur: { value: setup.blur }, uSize: { value: new THREE.Vector2(w, h) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uPower; uniform float uBlur; uniform vec2 uSize; varying vec2 vUv;
        void main(){ vec2 d = (0.5 - abs(vUv - 0.5)) * uSize; float a = smoothstep(0.0, uBlur, min(d.x, d.y)); gl_FragColor = vec4(vec3(uPower), a); }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    disposables.push(geometry, material);
  }

  const target = new THREE.WebGLCubeRenderTarget(size, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const camera = new THREE.CubeCamera(0.1, 50, target);
  const toneMapping = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  camera.update(renderer, scene);
  renderer.toneMapping = toneMapping;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromCubemap(target.texture);
  pmrem.dispose();
  disposables.forEach((item) => item.dispose());

  return { target, env };
}

/** Строит студию кодом, поэтому HDR-файл страница не качает. */
export function createStudio(renderer: THREE.WebGLRenderer, size: number, night: boolean): Studio {
  const neutral = shoot(renderer, size, night ? NEUTRAL : DAY);
  return {
    cube: neutral.target.texture,
    env: neutral.env.texture,
    dispose: () => [neutral.target, neutral.env].forEach((item) => item.dispose()),
  };
}
