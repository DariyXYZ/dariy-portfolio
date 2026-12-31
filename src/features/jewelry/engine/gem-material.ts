import * as THREE from "three";
import { lampShader, lampUniforms } from "./dawn";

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

/** Горный хрусталь: прозрачный кварц почти без игры цвета, внутри фотография породы. raw — природный кристалл: грани матовые, металл под ним просвечивает. */
export function createCrystal(geometry: THREE.BufferGeometry, cube: THREE.CubeTexture, rock: THREE.Texture, raw = false): THREE.ShaderMaterial {
  const material = createGemMaterial(extractPlanes(geometry), cube);
  material.defines.CLEAR = 1;
  if (raw) material.defines.RAW = 1;
  material.uniforms.uCore = { value: geometry.boundingBox!.getCenter(new THREE.Vector3()) };
  material.uniforms.uRock = { value: rock };
  material.transparent = true;
  /* Глубину камень пишет: иначе объектив размоет его там, где сквозь кольцо виден фон. */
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
      ...lampUniforms,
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
      ${lampShader}
      uniform float uStones;

      vec3 env(vec3 d){
        vec3 w = normalize(mat3(modelMatrix) * vTurn * d);
        return dawn(min(textureCube(uEnv, vec3(-w.x, w.yz)).rgb, vec3(9.0)), w) * uStones;
      }
      /* Вниз камень видит дно каста, а не студию. */
      #ifdef CLEAR
        #define FLOOR 0.75
      #else
        #define FLOOR 0.22
      #endif
      vec3 outside(vec3 d){ return env(d) * mix(FLOOR, 1.0, smoothstep(-0.35, 0.25, d.z)); }

      #ifdef CLEAR
        uniform vec3 uCore; uniform sampler2D uRock;
        float exitAt(vec3 ro, vec3 rd){
          float far = 1e9;
          for (int i = 0; i < PLANES; i++) {
            float q = dot(uPlanes[i].xyz, rd);
            if (q > 1e-4) far = min(far, (uPlanes[i].w - dot(uPlanes[i].xyz, ro)) / q);
          }
          return far;
        }
        /* Фотография лежит слоями в толще: при повороте слои расходятся, и видна глубина. */
        vec3 rock(vec3 p, float turn, float scale, vec2 shift, float blur){
          p -= uCore;
          vec2 q = p.xy + p.z * vec2(0.5, 0.35);
          #ifdef RAW
            q += uCore.xy * 1.7; /* у каждого камня своё место на фотографии */
          #endif
          return texture2D(uRock, mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q * scale + shift, blur).rgb;
        }
      #endif

      #ifdef RAW
        /* Белые блики: софтбоксы вокруг камня. При повороте грани вспыхивают и гаснут по очереди. */
        float flash(vec3 d){
          vec3 w = normalize(mat3(modelMatrix) * d);
          float s = 0.0;
          s = max(s, smoothstep(0.90, 0.975, dot(w, normalize(vec3(-0.55, 0.62, 0.56)))));
          s = max(s, smoothstep(0.93, 0.985, dot(w, normalize(vec3(0.72, 0.35, 0.60)))));
          s = max(s, smoothstep(0.94, 0.985, dot(w, normalize(vec3(0.15, -0.55, 0.82)))));
          s = max(s, smoothstep(0.92, 0.98, dot(w, normalize(vec3(-0.92, -0.05, 0.38)))));
          s = max(s, smoothstep(0.92, 0.98, dot(w, normalize(vec3(0.25, 0.95, 0.15)))));
          s = max(s, smoothstep(0.94, 0.985, dot(w, normalize(vec3(0.95, -0.25, 0.10)))));
          return s;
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
        return sum + k * 0.25 * uStudio;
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
          float far = exitAt(vP, inner);
          vec3 near = rock(vP + inner * 0.12, 0.0, 0.036, vec2(0.36, 0.52), -0.5);
          /* Дальний слой лежит на одной глубине и за стенку камня не загибается, иначе у края он тянется полосами. */
          float down = min(1.9 / max(abs(inner.z), 0.35), 5.0);
          vec3 deep = rock(vP + inner * down, 1.9, 0.05, vec2(0.71, 0.18), 1.0);
          vec3 stone = near * mix(vec3(1.0), deep * 2.0, 0.45);
          float l = dot(stone, vec3(0.3, 0.6, 0.1));
          /* Тёмные места породы прозрачнее, белые прожилки плотные. У фасок путь луча короче, они чище. */
          float milk = (1.0 - exp(-far * 1.5)) * mix(0.62, 1.0, smoothstep(0.15, 0.55, l));
          vec3 world = normalize(mat3(modelMatrix) * n);
          float glow = 1.0 + 0.3 * clamp(world.y * 0.6 + world.z * 0.5, -0.4, 1.0);
          /* Контраст вокруг средней яркости фотографии. */
          vec3 body = mix(vec3(l), stone, 0.7) * vec3(1.12, 1.15, 1.17) * pow(max(l, 0.02) / 0.48, 0.25) * glow * (uStudio + 0.03 * uLampPower * uStones);
          /* Кварц почти не разлагает свет: яркие цветные вспышки на фасках гасим. */
          c = min(c, vec3(1.6)); c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.25);
          c = mix(c, body, milk * 0.92);
          solid = mix(0.34 + 0.64 * milk, 1.0, f);
          #ifdef RAW
            /* Прозрачный кристалл: грань к зрителю пропускает металл, боковые отражают свет и белеют, рёбра светятся. */
            float rib = 1e9;
            for (int i = 0; i < PLANES; i++) {
              /* Сама грань и противоположная ей ребра не дают: там корень из нуля, и точка вспыхивает на весь кадр. */
              float turn = dot(uPlanes[i].xyz, n);
              if (abs(turn) < 0.995) rib = min(rib, (uPlanes[i].w - dot(uPlanes[i].xyz, vP)) / sqrt(1.0 - turn * turn));
            }
            rib = max(rib, 0.0);
            float through = smoothstep(0.62, 0.97, -dot(n, rd)), veil = smoothstep(0.55, 0.9, l);
            float side = dot(world, normalize(vec3(-0.45, 0.75, 0.5)));
            float edge = exp(-rib * 14.0) + 0.22 * exp(-rib * 2.5);
            vec3 light = vec3(0.95, 1.0, 1.03) * (uStudio + 0.03 * uLampPower * uStones);
            solid = clamp(mix(0.62, 0.1, through) + 0.3 * veil + 0.55 * edge + 0.25 * smoothstep(0.35, 1.2, dot(c, vec3(0.333))), 0.0, 0.95);
            c = mix(c * 0.7, light * (0.62 + 0.3 * side + 0.3 * edge), 0.65);
            /* Блик на самой грани и отсвет задней грани сквозь камень. */
            vec3 back = vec3(0.0); float reach = 1e9;
            for (int i = 0; i < PLANES; i++) {
              float q = dot(uPlanes[i].xyz, inner);
              if (q > 1e-4) { float s = (uPlanes[i].w - dot(uPlanes[i].xyz, vP)) / q; if (s < reach) { reach = s; back = uPlanes[i].xyz; } }
            }
            /* Природная грань чуть выпуклая и в ступеньках роста: блик идёт по ней полосой, а не заливает целиком. */
            vec3 bend = (vP - uCore) * 0.034 + 0.012 * sin(dot(vP, vec3(2.1, 3.3, 1.7)) + 2.0 * l);
            float front = flash(reflect(rd, normalize(n + bend)));
            float shine = max(front * mix(0.72, 1.0, veil), 0.5 * flash(reflect(rd, normalize(back + bend))));
            shine = max(shine, 0.8 * exp(-rib * 26.0));
            c = mix(c, vec3(1.9, 1.95, 2.0) * uStones, shine * 0.85);
            solid = max(solid, shine * 0.92);
          #endif
        #endif
        gl_FragColor = vec4(clamp(mix(c, env(reflect(rd, n)), f), 0.0, 9.0), solid);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
