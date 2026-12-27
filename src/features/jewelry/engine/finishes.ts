import * as THREE from "three";
import type { EnamelColor, EnamelId, FinishId, StoneId } from "../types";

export const STONES: Record<StoneId, { ior: number; dispersion: number; absorb: [number, number, number] }> = {
  clear: { ior: 2.2, dispersion: 0.045, absorb: [0.004, 0.002, 0] },
  garnet: { ior: 1.78, dispersion: 0.02, absorb: [0.05, 0.62, 0.5] },
  topaz: { ior: 1.62, dispersion: 0.016, absorb: [0.2, 0.045, 0.014] },
  peridot: { ior: 1.67, dispersion: 0.02, absorb: [0.17, 0.035, 0.42] },
};

/** Полосы отражения, как в Rhino: излом полосы выдаёт излом поверхности. */
function createZebra(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vV = -p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 r = reflect(-normalize(vV), normalize(vN));
        float a = atan(r.y, length(r.xz) * sign(r.z + 1e-5)) * 5.0;
        float s = abs(fract(a) - 0.5) - 0.25; float w = fwidth(a) + 1e-4;
        float v = w > 1.0 ? 0.5 : smoothstep(-w, w, s);
        gl_FragColor = vec4(vec3(mix(0.02, 0.9, v)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Чернёное серебро: оксид остаётся во впадинах, а выступы отполированы до металла. */
function createOxidized(): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({ color: 0xf1efeb, metalness: 1, roughness: 0.1, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "attribute float pit;\nvarying float vPit;\nvoid main() {\n  vPit = pit;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float vPit;\nvoid main() {")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float oxide = smoothstep(0.05, 0.24, vPit);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.012, 0.014), oxide);`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.55, oxide);`);
  };
  return material;
}

/** goldLight — своя карта отражений золота, остальные материалы берут общую из сцены. */
export function createFinish(id: FinishId, goldLight: THREE.Texture): THREE.Material {
  switch (id) {
    case "silver":
      return new THREE.MeshPhysicalMaterial({ color: 0xf6f4f0, metalness: 1, roughness: 0.07, vertexColors: true });
    case "gold":
      return new THREE.MeshPhysicalMaterial({
        color: 0xffd47c, metalness: 1, roughness: 0.06, vertexColors: true, envMap: goldLight,
      });
    case "black":
      return createOxidized();
    case "wax":
      return new THREE.MeshPhysicalMaterial({
        color: 0x1c56b8, metalness: 0, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, vertexColors: true,
      });
    case "zebra":
      return createZebra();
  }
}

/** Тот же материал после крацовки: матовый, серебро чуть теплее. Воск и зебра не меняются. */
export function createWorn(id: FinishId, goldLight: THREE.Texture): THREE.Material {
  const material = createFinish(id, goldLight);
  if (material instanceof THREE.MeshPhysicalMaterial && material.metalness === 1) {
    material.roughness = 0.25;
    if (id !== "gold") material.color.setHex(0xe9e6df);
  }
  return material;
}

/** Матовый молочный кварц: луч идёт сквозь толщу и собирает облака и прожилки, отражение студии размыто. */
export function createFrosted(geometry: THREE.BufferGeometry, cube: THREE.CubeTexture): THREE.ShaderMaterial {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uEnv: { value: cube }, uMin: { value: min.clone() }, uMax: { value: max.clone() } },
    vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vP; varying vec3 vEye;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vP = position;
        vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform samplerCube uEnv; uniform vec3 uMin; uniform vec3 uMax;
      varying vec3 vN; varying vec3 vW; varying vec3 vP; varying vec3 vEye;
      float hash(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x){
        vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p){ return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }
      vec3 env(vec3 d){ return min(textureCube(uEnv, vec3(-d.x, d.yz)).rgb, vec3(2.5)); }
      void main(){
        vec3 n = normalize(vN); vec3 v = normalize(vW - cameraPosition); vec3 r = reflect(v, n);
        vec3 t = normalize(cross(n, vec3(0.31, 0.9, 0.2))); vec3 b = cross(n, t);
        vec3 soft = vec3(0.0);
        for (int i = 0; i < 12; i++) {
          float k = float(i), q = k * 2.39996, w = 0.5 * sqrt((k + 0.5) / 12.0);
          soft += env(normalize(r + (t * cos(q) + b * sin(q)) * w));
        }
        soft /= 12.0;
        /* Путь внутри камня: от поверхности до выхода из пластины. */
        vec3 d = normalize(vP - vEye); d = normalize(d * vec3(0.65, 0.65, 1.0));
        vec3 far = max((uMin - vP) / (d + 1e-5), (uMax - vP) / (d + 1e-5));
        float len = clamp(min(far.x, min(far.y, far.z)), 0.0, 4.0), stride = len / 14.0;
        float shift = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); // без сдвига видны ступени шагов
        float clear = 1.0; vec3 tint = vec3(0.0);
        for (int i = 0; i < 14; i++) {
          vec3 p = vP + d * stride * (float(i) + shift);
          vec3 warp = p + 1.6 * vec3(noise(p * 0.45), noise(p * 0.45 + 9.0), noise(p * 0.45 + 21.0));
          float cloud = smoothstep(0.36, 0.72, fbm(warp * vec3(0.42, 0.3, 0.6)));
          float vein = 1.0 - smoothstep(0.0, 0.045, abs(fbm(warp * vec3(0.3, 0.5, 0.35) + 4.0) - 0.5));
          float a = 1.0 - exp(-(0.28 + 1.5 * cloud + 1.6 * vein) * stride);
          vec3 c = mix(vec3(0.42, 0.5, 0.56), vec3(0.86, 0.87, 0.88), cloud);
          c = mix(c, vec3(0.93, 0.84, 0.8), smoothstep(0.5, 0.7, noise(p * 0.33 + 15.0)) * 0.6);
          c = mix(c, vec3(1.0), vein * 0.7);
          tint += clear * a * c; clear *= 1.0 - a;
        }
        float f = 0.05 + 0.6 * pow(1.0 - clamp(-dot(n, v), 0.0, 1.0), 4.0);
        float grain = 0.97 + 0.06 * noise(vP * 14.0);
        float lit = 0.72 + 0.28 * clamp(n.y * 0.6 + n.z * 0.5, 0.0, 1.0);
        float body = 1.0 - clear;
        vec3 color = (body > 0.0 ? tint / body : vec3(0.8)) * lit * grain;
        color += soft * (f + 0.07);
        /* Матовая поверхность сама рассеивает свет: насквозь камень не прозрачен нигде. */
        gl_FragColor = vec4(color, clamp(0.4 + 0.6 * body + f * 0.3, 0.0, 0.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Жемчуг: мягкий розоватый блеск и слабый перелив у края. */
export function createPearl(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe6d3cf, metalness: 0.25, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.16,
    iridescence: 0.7, iridescenceIOR: 1.6, iridescenceThicknessRange: [320, 320], vertexColors: true,
  });
}

/** Подобраны так, чтобы в свете этой студии эмаль совпала с фотографиями Copine. */
const ENAMEL_COLORS: Record<EnamelColor, number> = {
  burgundy: 0x682e36, navy: 0x2e3b5d, brown: 0x4a3431, white: 0xededea, grey: 0x99a7ae,
};

/** Горячая эмаль: цвет в глубине, сверху стекло. Слой в файлах местами открытый, поэтому две стороны. */
export function createEnamel(): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    metalness: 0, roughness: 0.35, specularIntensity: 0, clearcoat: 1, clearcoatRoughness: 0.04,
    vertexColors: true, side: THREE.DoubleSide,
  });
  /* Серые стены студии отбеливали бы тёмные цвета, в стекле отражаются только софтбоксы. */
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
      float lamp = max(clearcoatRadiance.r, max(clearcoatRadiance.g, clearcoatRadiance.b));
      clearcoatRadiance *= mix(0.12, 1.0, smoothstep(0.8, 2.4, lamp));`);
  };
  return material;
}

export function paintEnamel(material: THREE.MeshPhysicalMaterial, id: EnamelId): void {
  if (id !== "none") material.color.setHex(ENAMEL_COLORS[id]);
}
