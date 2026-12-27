import * as THREE from "three";

const MAX_PLANES = 128;

/**
 * Огранённый камень — выпуклый многогранник, поэтому путь луча внутри считается
 * точно: ближайшая из плоскостей граней и есть выход. Без BVH и текстур.
 */
export function extractPlanes(geometry: THREE.BufferGeometry): THREE.Vector4[] {
  const position = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const count = index ? index.count : position.count;
  const planes: THREE.Vector4[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const center = new THREE.Vector3();
  geometry.computeBoundingBox();
  geometry.boundingBox!.getCenter(center);
  const size = geometry.boundingBox!.getSize(new THREE.Vector3()).length();

  for (let i = 0; i < count; i += 3) {
    const at = (k: number) => (index ? index.getX(i + k) : i + k);
    a.fromBufferAttribute(position, at(0));
    b.fromBufferAttribute(position, at(1));
    c.fromBufferAttribute(position, at(2));
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.length() < size * size * 1e-7) continue;
    n.normalize();
    if (n.dot(a.clone().sub(center)) < 0) n.negate();
    const w = n.dot(a);
    const same = planes.some((p) => p.x * n.x + p.y * n.y + p.z * n.z > 0.9995 && Math.abs(p.w - w) < size * 2e-3);
    if (!same) planes.push(new THREE.Vector4(n.x, n.y, n.z, w));
  }
  return planes.slice(0, MAX_PLANES);
}

/** Горный хрусталь: прозрачный кварц почти без игры цвета. */
export function createCrystal(geometry: THREE.BufferGeometry, cube: THREE.CubeTexture): THREE.ShaderMaterial {
  const material = createGemMaterial(extractPlanes(geometry), cube);
  material.defines.CLEAR = 1;
  material.uniforms.uCore = { value: geometry.boundingBox!.getCenter(new THREE.Vector3()) };
  material.transparent = true;
  material.depthWrite = false;
  material.uniforms.uIor.value = 1.55;
  material.uniforms.uDispersion.value = 0.006;
  material.uniforms.uAbsorb.value.set(0.006, 0.003, 0.002);
  return material;
}

export function createGemMaterial(planes: THREE.Vector4[], cube: THREE.CubeTexture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    defines: { PLANES: planes.length, BOUNCES: 6 },
    uniforms: {
      uPlanes: { value: planes },
      uEnv: { value: cube },
      uIor: { value: 2.2 },
      uDispersion: { value: 0.045 },
      uAbsorb: { value: new THREE.Vector3() },
      uEye: { value: new THREE.Vector3() },
    },
    vertexShader: `
      uniform vec3 uEye;
      varying vec3 vP; varying vec3 vN; varying vec3 vEye; varying mat3 vTurn;
      void main(){
        vP = position; vN = normal; vEye = uEye; vTurn = mat3(1.0);
        vec4 p = vec4(position, 1.0);
        /* Россыпь: у каждого камня свой поворот, луч считаем в его координатах. */
        #ifdef USE_INSTANCING
          vTurn = mat3(instanceMatrix);
          vEye = transpose(vTurn) * (uEye - instanceMatrix[3].xyz);
          p = instanceMatrix * p;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `
      uniform vec4 uPlanes[PLANES]; uniform samplerCube uEnv; uniform float uIor; uniform float uDispersion;
      uniform vec3 uAbsorb; uniform mat4 modelMatrix;
      varying vec3 vP; varying vec3 vN; varying vec3 vEye; varying mat3 vTurn;

      vec3 env(vec3 d){
        vec3 w = normalize(mat3(modelMatrix) * vTurn * d);
        return min(textureCube(uEnv, vec3(-w.x, w.yz)).rgb, vec3(9.0));
      }
      /* Вниз камень видит дно каста, а не студию. */
      #ifdef CLEAR
        #define FLOOR 0.75
      #else
        #define FLOOR 0.22
      #endif
      vec3 outside(vec3 d){ return env(d) * mix(FLOOR, 1.0, smoothstep(-0.35, 0.25, d.z)); }

      #ifdef CLEAR
        uniform vec3 uCore;
        float hash(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float noise(vec3 x){
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        float exitAt(vec3 ro, vec3 rd){
          float far = 1e9;
          for (int i = 0; i < PLANES; i++) {
            float q = dot(uPlanes[i].xyz, rd);
            if (q > 1e-4) far = min(far, (uPlanes[i].w - dot(uPlanes[i].xyz, ro)) / q);
          }
          return far;
        }
        /* Мельчайшие пузырьки: в кварце они лежат тонкими изогнутыми вуалями, между ними камень чистый. */
        float dust(vec3 ro, vec3 rd, float far, float pixel){
          float sum = 0.0;
          for (int i = 0; i < 30; i++) {
            float s = (float(i) + 0.5) * 0.14; if (s > far) break;
            vec3 cell = floor((ro + rd * s) / 0.3);
            vec3 h = vec3(hash(cell + 3.1), hash(cell + 17.7), hash(cell + 41.3));
            float veil = 1.0 - smoothstep(0.0, 0.07, abs(noise(cell * 0.085 + 6.0) - 0.5));
            veil *= smoothstep(0.35, 0.65, noise(cell * 0.11 + 31.0));
            if (hash(cell + 71.9) > mix(0.006, 0.95, veil)) continue;
            vec3 to = (cell + 0.2 + 0.6 * h) * 0.3 - ro;
            float at = dot(to, rd); if (at < 0.0 || at > far) continue;
            float g = hash(cell + 97.3), size = mix(0.008, 0.026, g * g * g);
            float wide = max(size, pixel * 0.6); // мельче пикселя: точка бледнеет, а не мерцает
            sum += smoothstep(wide * 1.5, wide * 0.4, length(to - rd * at)) * size / wide * mix(0.4, 1.0, h.x);
          }
          return min(sum, 0.9);
        }
        /* Перистая трещинка: маленькая изогнутая плоскость с шелковистыми штрихами, ярче под скользящим углом. */
        float feather(vec3 ro, vec3 rd, float far, vec3 at, vec3 n, float size){
          float q = dot(n, rd); if (abs(q) < 0.02) return 0.0;
          float s = dot(uCore + at - ro, n) / q; if (s < 0.0 || s > far) return 0.0;
          vec3 p = ro + rd * s - uCore - at, u = normalize(cross(n, vec3(0.2, 0.3, 0.9))), v = cross(n, u);
          vec2 m = vec2(dot(p, u), dot(p, v)) / size;
          m.y += 0.12 * m.x * m.x; // изгиб
          float edge = length(m * vec2(1.0, 2.1)) + 0.5 * (noise(vec3(m * 3.0, 1.0)) - 0.5);
          float silk = noise(vec3(m.x * 5.0 + m.y * 3.0, m.y * 38.0, 2.0)) * 0.6 + noise(vec3(m.x * 14.0, m.y * 80.0, 7.0)) * 0.4;
          return smoothstep(1.0, 0.25, edge) * smoothstep(0.35, 0.85, silk) * mix(0.85, 0.4, abs(q));
        }
      #endif

      float fresnel(float c, float r0){ return r0 + (1.0 - r0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }

      vec3 trace(vec3 ro, vec3 rd, float ior, float r0){
        vec3 sum = vec3(0.0); vec3 k = vec3(1.0);
        for (int b = 0; b < BOUNCES; b++) {
          float t = 1e9; vec3 n = vec3(0.0, 0.0, 1.0);
          for (int i = 0; i < PLANES; i++) {
            float q = dot(uPlanes[i].xyz, rd);
            if (q > 1e-4) {
              float s = (uPlanes[i].w - dot(uPlanes[i].xyz, ro)) / q;
              if (s < t) { t = s; n = uPlanes[i].xyz; }
            }
          }
          t = max(t, 0.0);
          ro += rd * t; k *= exp(-uAbsorb * t);
          vec3 o = refract(rd, -n, ior);
          if (dot(o, o) > 0.0) {
            float f = fresnel(dot(o, n), r0);
            sum += k * (1.0 - f) * outside(o); k *= f;
          }
          rd = reflect(rd, n);
        }
        return sum + k * 0.25;
      }

      void main(){
        vec3 n = normalize(vN); vec3 rd = normalize(vP - vEye);
        if (dot(n, rd) > 0.0) n = -n;
        float r0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
        float f = fresnel(-dot(n, rd), r0);
        vec3 c;
        c.r = trace(vP, refract(rd, n, 1.0 / (uIor - uDispersion)), uIor - uDispersion, r0).r;
        c.g = trace(vP, refract(rd, n, 1.0 / uIor), uIor, r0).g;
        c.b = trace(vP, refract(rd, n, 1.0 / (uIor + uDispersion)), uIor + uDispersion, r0).b;
        float solid = 1.0;
        #ifdef CLEAR
          /* Сквозь кристалл видно кольцо, прозрачность чуть неровная, как у природного кварца. */
          solid = 0.3 + 0.24 * (noise(vP * 0.42 + 2.0) - 0.5);
          c = c * 1.15 + 0.06;
          vec3 inner = refract(rd, n, 1.0 / uIor);
          float far = exitAt(vP, inner), pixel = length(fwidth(vP));
          float mote = dust(vP, inner, far, pixel);
          mote = max(mote, feather(vP, inner, far, vec3(-4.3, 3.6, 0.0), normalize(vec3(0.7, 0.25, 0.6)), 1.7));
          mote = max(mote, feather(vP, inner, far, vec3(4.6, -2.2, -0.1), normalize(vec3(-0.3, 0.75, 0.55)), 1.3));
          c = mix(c, vec3(1.15), mote);
          solid = mix(mix(solid, 1.0, f), 1.0, mote);
        #endif
        gl_FragColor = vec4(mix(c, env(reflect(rd, n)), f), solid);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
