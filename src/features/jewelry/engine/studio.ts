import * as THREE from "three";

type Box = { size: [number, number]; at: [number, number, number]; power: number };

/** Софтбоксы и чёрные флаги вокруг изделия: контраст между ними и рисует металл. */
const LIGHTS: Box[] = [
  { size: [9, 5], at: [0, 9, 2], power: 7 },
  { size: [2.2, 11], at: [-9, 1, 3], power: 9 },
  { size: [5, 8], at: [9, 2, 1], power: 3.2 },
  { size: [0.7, 9], at: [5, 0, 8.5], power: 11 },
  { size: [7, 1], at: [-2, -8, 4], power: 1.6 },
  { size: [3, 3], at: [-4, 5, -9], power: 5 },
];
const FLAGS: Box[] = [
  { size: [3, 12], at: [-6, 0, 7.5], power: 0.01 },
  { size: [4, 10], at: [7.5, -1, 5.5], power: 0.015 },
  { size: [12, 3], at: [0, -3.5, 9], power: 0.03 },
  { size: [8, 8], at: [3, 2, -9.5], power: 0.05 },
];

export type Studio = { cube: THREE.CubeTexture; env: THREE.Texture; dispose: () => void };

/** Строит студию кодом, поэтому HDR-файл страница не качает. */
export function createStudio(renderer: THREE.WebGLRenderer, size: number): Studio {
  const scene = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];

  const domeGeometry = new THREE.SphereGeometry(20, 48, 32);
  const domeMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vDir; void main(){ float y = normalize(vDir).y; float v = mix(0.22, 1.15, smoothstep(-0.8, 0.8, y)); gl_FragColor = vec4(vec3(v) * vec3(0.98, 1.0, 1.03), 1.0); }`,
  });
  scene.add(new THREE.Mesh(domeGeometry, domeMaterial));
  disposables.push(domeGeometry, domeMaterial);

  for (const { size: [w, h], at, power } of [...LIGHTS, ...FLAGS]) {
    const geometry = new THREE.PlaneGeometry(w, h);
    /* Край мягкий: у настоящего софтбокса блик не обрывается линией. */
    const material = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: { uPower: { value: power }, uSize: { value: new THREE.Vector2(w, h) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uPower; uniform vec2 uSize; varying vec2 vUv;
        void main(){ vec2 d = (0.5 - abs(vUv - 0.5)) * uSize; float a = smoothstep(0.0, 0.45, min(d.x, d.y)); gl_FragColor = vec4(vec3(uPower), a); }`,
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

  return {
    cube: target.texture,
    env: env.texture,
    dispose: () => {
      target.dispose();
      env.dispose();
    },
  };
}
