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
