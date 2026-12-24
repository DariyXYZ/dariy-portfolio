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
      vec3 outside(vec3 d){ return env(d) * mix(0.22, 1.0, smoothstep(-0.35, 0.25, d.z)); }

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
          t = max(t, 0.0); ro += rd * t; k *= exp(-uAbsorb * t);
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
        gl_FragColor = vec4(mix(c, env(reflect(rd, n)), f), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
