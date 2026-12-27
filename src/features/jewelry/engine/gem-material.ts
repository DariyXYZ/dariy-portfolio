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
        float fbm(vec3 p){ return noise(p) * 0.5 + noise(p * 2.03 + 7.0) * 0.3 + noise(p * 4.1 + 3.0) * 0.2; }
        /* Рыхлый участок на внутренней плоскости: мелкая крошка с размытым краем. */
        float loose(vec3 ro, vec3 rd, float far, vec3 at, vec3 n, float size){
          float q = dot(n, rd); q = abs(q) < 0.04 ? 0.04 : q;
          float s = dot(uCore + at - ro, n) / q;
          vec3 p = ro + rd * s - uCore;
          float edge = length(p - at) / size + 1.1 * (fbm(p * 0.7 + at) - 0.5);
          return smoothstep(1.0, 0.2, edge) * (0.25 + 0.75 * smoothstep(0.35, 0.7, fbm(p * 3.6))) * step(0.0, s) * step(s, far);
        }
        /* Волосяная трещина: почти прямой отрезок в толще, чуть ломаный, местами прерывается. */
        float hair(vec3 ro, vec3 rd, vec3 a, vec3 b, float pixel){
          vec3 o = ro - uCore - a, d = b - a;
          float dd = dot(d, d), dr = dot(d, rd), k = clamp((dot(o, d) - dot(o, rd) * dr) / (dd - dr * dr), 0.0, 1.0);
          vec3 w = o - d * k; w -= rd * dot(w, rd);
          float t = k * sqrt(dd);
          w += 0.16 * (vec3(noise(vec3(t * 1.3, a.xy)), noise(vec3(a.yx, t * 1.3)), 0.5) - 0.5) + 0.05 * (noise(vec3(t * 5.0, a.yz)) - 0.5);
          float wide = 0.012 + pixel * 0.35, gap = smoothstep(0.25, 0.5, noise(vec3(t * 2.2, a.zx * 3.0)));
          return (1.0 - smoothstep(wide * 0.4, wide * 1.6, length(w))) * gap * smoothstep(0.0, 0.1, k) * smoothstep(1.0, 0.75, k);
        }
        /* Тёмная иголка рутила: отрезок в толще, к концам сходит на нет. */
        float needle(vec3 ro, vec3 rd, vec3 a, vec3 b, float pixel){
          vec3 o = ro - uCore - a, d = b - a;
          float dd = dot(d, d), dr = dot(d, rd), k = clamp((dot(o, d) - dot(o, rd) * dr) / (dd - dr * dr), 0.0, 1.0);
          vec3 w = o - d * k; w -= rd * dot(w, rd);
          float wide = 0.035 * sin(3.1416 * clamp(k, 0.02, 0.98)) + pixel * 0.4;
          return 1.0 - smoothstep(wide * 0.5, wide * 1.4, length(w));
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
          vec3 inner = refract(rd, n, 1.0 / uIor);
          float far = exitAt(vP, inner), pixel = length(fwidth(vP));
          /* Молочная толща: чем длиннее путь луча, тем плотнее, поэтому фаски светлее и прозрачнее середины. */
          vec3 mid = vP + inner * far * 0.5;
          float milk = 1.0 - exp(-far * mix(0.45, 1.05, smoothstep(0.3, 0.7, fbm(mid * 0.2 + 5.0))));
          vec3 world = normalize(mat3(modelMatrix) * n);
          float glow = 0.6 + 0.2 * clamp(world.y * 0.6 + world.z * 0.5, -0.4, 1.0) + 0.16 * (fbm(mid * 0.5 + 11.0) - 0.5);
          vec3 body = vec3(0.97, 1.0, 0.985) * glow;
          float line = hair(vP, inner, vec3(-4.6, 4.9, 0.4), vec3(-2.2, 1.4, -0.3), pixel);
          line = max(line, hair(vP, inner, vec3(-3.4, 4.6, 0.2), vec3(-3.0, 2.2, 0.5), pixel) * 0.7);
          line = max(line, hair(vP, inner, vec3(0.8, 5.4, -0.4), vec3(4.9, 2.6, 0.3), pixel) * 0.8);
          line = max(line, hair(vP, inner, vec3(2.0, 0.9, 0.5), vec3(3.4, -3.8, -0.2), pixel));
          line = max(line, hair(vP, inner, vec3(1.3, -0.6, -0.5), vec3(4.4, -1.7, 0.1), pixel) * 0.6);
          line = max(line, hair(vP, inner, vec3(-5.4, -3.2, 0.3), vec3(-1.2, -5.3, 0.1), pixel) * 0.7);
          float crumb = loose(vP, inner, far, vec3(2.6, -0.4, -0.1), normalize(vec3(-0.35, 0.3, 0.85)), 2.6);
          crumb = max(crumb, loose(vP, inner, far, vec3(-3.4, 2.9, 0.2), normalize(vec3(0.5, 0.2, 0.8)), 1.9) * 0.8);
          crumb = max(crumb, loose(vP, inner, far, vec3(-0.6, -5.2, 0.0), normalize(vec3(0.1, 0.6, 0.75)), 2.4) * 0.9);
          vec2 flaw = vec2(line, crumb);
          c = mix(c * 1.1, body, milk * 0.88);
          c = mix(c, vec3(1.0), clamp(flaw.x * 0.75 + flaw.y * 0.4, 0.0, 0.85));
          float dark = needle(vP, inner, vec3(-3.4, -1.9, 0.3), vec3(-0.4, -2.9, -0.4), pixel);
          c = mix(c, vec3(0.12, 0.12, 0.115), dark * 0.65);
          solid = max(mix(0.34 + 0.62 * milk, 1.0, f), max(dark * 0.8, clamp(flaw.x * 0.8 + flaw.y * 0.5, 0.0, 0.9)));
        #endif
        gl_FragColor = vec4(mix(c, env(reflect(rd, n)), f), solid);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
