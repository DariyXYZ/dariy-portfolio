import * as THREE from "three";

type Box = { size: [number, number]; at: [number, number, number]; power: number };
type Rgb = [number, number, number];
/** Купол плавно идёт от цвета снизу к цвету сверху, на нём висят софтбоксы и флаги. */
type Setup = { floor: Rgb; ceiling: Rgb; blur: number; boxes: Box[] };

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

/** Мягкий свет для металла. Все пятна широкие и без видимого края, поэтому на гладкой форме остаются только плавные переходы. */
type Soft = { floor: number; horizon: number; ceiling: number; key: number; side: number; shade: number };

const SOFT_NIGHT: Soft = { floor: 0.17, horizon: 0.3, ceiling: 0.62, key: 4.2, side: 3, shade: 0.9 };
const SOFT_DAY: Soft = { floor: 0.88, horizon: 0.96, ceiling: 1.14, key: 2.4, side: 1.6, shade: 0.88 };

/** Фотостудия с рассеивателями: большой экран сверху слева, вытянутый экран справа, по бокам и сзади плавно темнее, это и рисует объём. */
const ROOM = `
  uniform float uFloor, uHorizon, uRoof, uKey, uSide, uShade; varying vec3 vDir;
  /* Рассеиватель: овал в направлении at, half — его полуразмеры, яркость спадает от центра до нуля. */
  float panel(vec3 d, vec3 at, vec2 half_, float inner){
    vec3 c = normalize(at), u = normalize(cross(vec3(0.0, 1.0, 0.001), c)), v = cross(c, u);
    float front = dot(d, c);
    vec2 p = vec2(dot(d, u), dot(d, v)) / (half_ * max(front, 0.05));
    return front > 0.0 ? 1.0 - smoothstep(inner, 1.3, length(p)) : 0.0;
  }
  void main(){
    vec3 d = normalize(vDir);
    float light = mix(uFloor, uHorizon, smoothstep(-1.0, 0.05, d.y));
    light = mix(light, uRoof, smoothstep(-0.05, 0.95, d.y));
    /* Тёмные шторы: слева, справа и позади. Край растянут, чтобы на шаре и трубке не было видно ни дуг, ни полос. */
    float dark = panel(d, vec3(-1.0, -0.12, 0.0), vec2(0.36, 1.3), 0.32);
    dark = max(dark, panel(d, vec3(1.0, -0.5, 0.0), vec2(0.46, 0.85), 0.32));
    dark = max(dark, panel(d, vec3(0.25, -0.1, -1.0), vec2(1.2, 0.5), 0.32));
    light *= 1.0 - uShade * dark;
    light += uKey * panel(d, vec3(-0.55, 0.9, 0.5), vec2(0.95, 0.62), 0.55);
    light += uSide * panel(d, vec3(0.95, 0.35, 0.6), vec2(0.3, 0.95), 0.5);
    gl_FragColor = vec4(light * vec3(0.992, 1.0, 1.008), 1.0);
  }`;

export type Studio = { cube: THREE.CubeTexture; env: THREE.Texture; dispose: () => void };

/** Студия с софтбоксами. Её видят только камни: огранке нужны резкие края, иначе она не играет. */
function stoneRoom(night: boolean): Room {
  const { floor, ceiling, boxes, blur } = night ? NEUTRAL : { ...NEUTRAL, floor: [0.8, 0.81, 0.83], ceiling: [1.45, 1.46, 1.49] };
  const scene = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];

  const domeGeometry = new THREE.SphereGeometry(20, 48, 32);
  const domeMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uFloor: { value: floor }, uCeiling: { value: ceiling } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uFloor; uniform vec3 uCeiling; varying vec3 vDir;
      void main(){ gl_FragColor = vec4(mix(uFloor, uCeiling, smoothstep(-0.8, 0.8, normalize(vDir).y)), 1.0); }`,
  });
  scene.add(new THREE.Mesh(domeGeometry, domeMaterial));
  disposables.push(domeGeometry, domeMaterial);

  for (const { size: [w, h], at, power } of boxes) {
    const geometry = new THREE.PlaneGeometry(w, h);
    /* Край мягкий: у настоящего софтбокса блик не обрывается линией. */
    const material = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: { uPower: { value: power }, uBlur: { value: blur }, uSize: { value: new THREE.Vector2(w, h) } },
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

  return { scene, dispose: () => disposables.forEach((item) => item.dispose()) };
}

type Room = { scene: THREE.Scene; dispose: () => void };

function metalRoom({ floor, horizon, ceiling, key, side, shade }: Soft): Room {
  const geometry = new THREE.SphereGeometry(20, 48, 32);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uFloor: { value: floor }, uHorizon: { value: horizon }, uRoof: { value: ceiling }, uKey: { value: key }, uSide: { value: side }, uShade: { value: shade } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: ROOM,
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geometry, material));
  return { scene, dispose: () => [geometry, material].forEach((item) => item.dispose()) };
}

function shoot(renderer: THREE.WebGLRenderer, size: number, room: Room): THREE.WebGLCubeRenderTarget {
  const target = new THREE.WebGLCubeRenderTarget(size, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const toneMapping = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  new THREE.CubeCamera(0.1, 50, target).update(renderer, room.scene);
  renderer.toneMapping = toneMapping;
  room.dispose();
  return target;
}

/** Строит студию кодом, поэтому HDR-файл страница не качает. cube видят камни, env отражается в металле. */
export function createStudio(renderer: THREE.WebGLRenderer, size: number, night: boolean): Studio {
  const stones = shoot(renderer, size, stoneRoom(night));
  const room = shoot(renderer, 512, metalRoom(night ? SOFT_NIGHT : SOFT_DAY));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromCubemap(room.texture);
  pmrem.dispose();
  room.dispose();
  return { cube: stones.texture, env: env.texture, dispose: () => [stones, env].forEach((item) => item.dispose()) };
}
