import * as THREE from "three";
import type { EnamelColor, EnamelId, FinishId } from "../types";

/** Прозрачный белый камень. */
export const STONE = { ior: 2.2, dispersion: 0.045, absorb: [0.004, 0.002, 0] as const };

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

/**
 * Золото 18К. Свет тот же, что у серебра, но золото узнаётся по перепаду цвета, а не по ровной жёлтой заливке:
 * в тени оно коричневое (свет отразился от золота несколько раз), в середине насыщенно-жёлтое, в узком блике почти белое.
 */
function createGold(): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({ color: 0xffd978, metalness: 1, roughness: 0.07, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
      float shade = 1.0 - smoothstep(0.22, 0.8, peak);
      outgoingLight *= mix(vec3(1.35), vec3(0.4, 0.29, 0.13), shade);
      peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
      outgoingLight = mix(outgoingLight, vec3(peak) * vec3(1.0, 0.965, 0.86), 0.9 * smoothstep(1.7, 4.6, peak));
      #include <opaque_fragment>`);
  };
  return material;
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

/** Плавный шум по координатам модели в мм. */
const NOISE = `
        float grainHash(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float grainNoise(vec3 x){
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(grainHash(i), grainHash(i + vec3(1,0,0)), f.x), mix(grainHash(i + vec3(0,1,0)), grainHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(grainHash(i + vec3(0,0,1)), grainHash(i + vec3(1,0,1)), f.x), mix(grainHash(i + vec3(0,1,1)), grainHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`;

export function createFinish(id: FinishId): THREE.Material {
  switch (id) {
    case "silver":
      return new THREE.MeshPhysicalMaterial({ color: 0xf6f4f0, metalness: 1, roughness: 0.07, vertexColors: true });
    case "gold":
      return createGold();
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

/**
 * Металл после литья: цвет как у остальных изделий, гладкие места блестят, грубые матовые и в мелком зерне.
 * Зерно мельче 0,2 мм в сетку не помещается, поэтому рисуем его наклоном нормали. Где зерно, а где гладко, записано в модели (атрибут grain).
 * На гладких местах глянец слегка неровный, как у оплавленного серебра.
 * Воск и зебра не меняются.
 */
export function createWorn(id: FinishId): THREE.Material {
  const material = createFinish(id);
  if (!(material instanceof THREE.MeshPhysicalMaterial) || material.metalness !== 1) return material;
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "attribute float grain;\nvarying float vGrain;\nvarying vec3 vSpot;\nvoid main() {\n  vSpot = position;\n  vGrain = grain;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying float vGrain;
        varying vec3 vSpot;
        ${NOISE}
        /* Высота зерна в мм. Слой, который мельче пикселя, гаснет, иначе он мерцает. */
        float grainHeight(vec3 p, float pixel, float crust){
          vec3 keep = 1.0 - smoothstep(0.25, 0.7, vec3(3.2, 7.0, 15.0) * pixel);
          /* Слои повёрнуты друг к другу, иначе зерно ложится клеткой. */
          vec3 a = vec3(0.8 * p.x - 0.6 * p.y, 0.48 * p.x + 0.64 * p.y - 0.6 * p.z, 0.36 * p.x + 0.48 * p.y + 0.8 * p.z);
          vec3 b = vec3(0.36 * p.x + 0.48 * p.y - 0.8 * p.z, -0.8 * p.x + 0.6 * p.y, 0.48 * p.x + 0.64 * p.y + 0.6 * p.z);
          a += 0.18 * grainNoise(b * 1.7);
          float fold = abs(grainNoise(a * 3.2 + 2.0) - 0.5) * 2.0;
          float grit = abs(grainNoise(b * 7.0 + 9.0) - 0.5) * 2.0;
          return keep.x * fold * mix(0.002, 0.045, crust) + keep.y * grit * mix(0.001, 0.022, crust) + keep.z * grainNoise(a * 15.0) * mix(0.001, 0.008, crust);
        }
        void main() {`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        float polish = 1.0 - clamp(vGrain, 0.0, 1.0);
        float haze = grainNoise(vSpot * 0.55 + 3.0) * 0.6 + grainNoise(vSpot * 1.9 + 8.0) * 0.4;
        roughnessFactor = max(roughnessFactor, mix(0.1, 0.32, 1.0 - polish)) + polish * 0.12 * smoothstep(0.35, 0.75, haze);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 dx = dFdx(vSpot), dy = dFdy(vSpot);
          float pixel = max(length(dx), length(dy));
          float crust = clamp(vGrain, 0.0, 1.0);
          float h = grainHeight(vSpot, pixel, crust);
          vec2 slope = vec2(grainHeight(vSpot + dx, pixel, crust) - h, grainHeight(vSpot + dy, pixel, crust) - h);
          /* Наклон по экранным производным, как в bumpmap_pars_fragment, но с высотой в мм. */
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          float unit = length(sx) / max(length(dx), 1e-6);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * unit * (slope.x * r1 + slope.y * r2));
        }`);
  };
  material.customProgramCacheKey = () => `worn-${id}`;
  return material;
}

/**
 * Матовый лист: тонкая штриховка наждаком в пять направлений, блик от неё широкий и мягкий.
 * Штрихи рисуются наклоном нормали, на мелком виде гаснут и остаётся ровный сатин. Воск и зебра не меняются.
 */
export function createSatin(id: FinishId): THREE.Material {
  const material = createFinish(id);
  if (!(material instanceof THREE.MeshPhysicalMaterial) || material.metalness !== 1) return material;
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vSpot;\nvarying vec3 vFace;\nvoid main() {\n  vSpot = position;\n  vFace = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vSpot;
        varying vec3 vFace;
        ${NOISE}
        /* Высота штрихов в мм в плоскости грани. Штрих длинный, чуть изогнутый, шириной около 0,1 мм. */
        float strokes(vec2 p, float pixel){
          float keep = 1.0 - smoothstep(0.35, 1.1, 8.0 * pixel), sum = 0.0;
          for (int i = 0; i < 5; i++) {
            float turn = 0.35 + float(i) * 0.67, c = cos(turn), s = sin(turn);
            vec2 q = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
            q.y += 0.012 * q.x * q.x;
            float line = grainNoise(vec3(q.x * 0.22, q.y * 8.0, float(i) * 7.0 + 3.0));
            float patchy = smoothstep(0.3, 0.7, grainNoise(vec3(p * 0.16, float(i) * 5.0 + 1.0)));
            sum += (line + 0.6 * smoothstep(0.72, 0.95, line)) * patchy;
          }
          return sum * keep * 0.006;
        }
        void main() {
          vec3 side = abs(vFace);
          float across = side.z > max(side.x, side.y) ? 0.0 : side.x > side.y ? 1.0 : 2.0;
          vec2 sheet = across < 0.5 ? vSpot.xy : across < 1.5 ? vSpot.yz : vSpot.xz;`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = 0.3;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec2 dx = dFdx(sheet), dy = dFdy(sheet);
          float pixel = max(length(dx), length(dy));
          float h = strokes(sheet, pixel);
          vec2 slope = vec2(strokes(sheet + dx, pixel) - h, strokes(sheet + dy, pixel) - h);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          float unit = length(sx) / max(length(dFdx(vSpot)), 1e-6);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * unit * (slope.x * r1 + slope.y * r2));
        }`);
  };
  material.customProgramCacheKey = () => `satin-${id}`;
  return material;
}

/**
 * Барочный жемчуг: кремовое тело, по которому пятнами вспыхивают голубой, розовый, персиковый и зеленоватый.
 * Цвет зависит от угла взгляда и от места, поэтому при вращении он плывёт. Поверхность слегка неровная, и блики ломаются.
 */
export function createPearl(): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xf4ede2, metalness: 0.22, roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.09, vertexColors: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vSpot;\nvarying mat3 vTurn;\nvoid main() {\n  vSpot = position;\n  vTurn = normalMatrix;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vSpot;
        varying mat3 vTurn;
        ${NOISE}
        vec3 noise3(vec3 p){ return vec3(grainNoise(p + 4.0), grainNoise(p + 17.0), grainNoise(p + 31.0)) - 0.5; }
        void main() {
          vec3 warp = noise3(vSpot * 0.7);
          float cloud = grainNoise(vSpot * 0.55 + warp * 1.8 + 9.0);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 bump = vTurn * (warp + 0.25 * noise3(vSpot * 2.1));
          normal = normalize(normal + 0.05 * bump / max(length(vTurn[0]), 1e-6));
        }`)
      .replace("#include <clearcoat_normal_fragment_maps>", "#include <clearcoat_normal_fragment_maps>\n        clearcoatNormal = normalize(mix(nonPerturbedNormal, normal, 0.7));")
      .replace("#include <opaque_fragment>", `{
          float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          float phase = 1.5 * facing + 1.1 * cloud + 0.5 * warp.y;
          vec3 orient = 0.5 + 0.5 * cos(6.2832 * (phase + vec3(0.0, 0.28, 0.58)));
          /* Пятна цвета с мягким краем: между ними жемчуг остаётся кремовым. */
          float patchy = smoothstep(0.36, 0.62, grainNoise(vSpot * 0.8 - warp * 1.4 + 23.0));
          float amount = mix(0.2, 0.75, patchy) * mix(1.0, 0.7, facing);
          outgoingLight *= mix(vec3(1.0), 0.66 + 0.62 * orient, amount);
        }
        #include <opaque_fragment>`);
  };
  return material;
}

/** Место в мм и тон, записанный в модели (атрибут grain). */
function stoneShader(material: THREE.MeshPhysicalMaterial, color: string, after: string): THREE.MeshPhysicalMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "attribute float grain;\nvarying float vTone;\nvarying vec3 vSpot;\nvarying mat3 vTurn;\nvoid main() {\n  vSpot = position;\n  vTone = grain;\n  vTurn = normalMatrix;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying float vTone;
        varying vec3 vSpot;
        varying mat3 vTurn;
        ${NOISE}
        float layers(vec3 p){ return 0.5 * grainNoise(p) + 0.3 * grainNoise(p * 2.3 + 5.0) + 0.2 * grainNoise(p * 5.1 + 11.0); }
        void main() {`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${color}`)
      .replace("#include <opaque_fragment>", `${after}\n#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => color + after;
  return material;
}

/**
 * Колотый розовый камень. Цвет берётся из картинки, снятой сверху по габариту модели: у каждого осколка в ней свой кусок породы.
 * Сколы и шершавость есть в самой модели, картинка добавляет мелкий рельеф. Лака нет: блестят только светлые чешуйки.
 */
export function createRock(photo: THREE.Texture, box: THREE.Box3): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.7, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPhoto = { value: photo };
    shader.uniforms.uFrame = { value: new THREE.Vector4(box.min.x, box.min.y, box.max.x - box.min.x, box.max.y - box.min.y) };
    shader.uniforms.uTop = { value: box.max.z };
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vSpot;\nvarying vec3 vFace;\nvoid main() {\n  vSpot = position;\n  vFace = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vSpot;
        varying vec3 vFace;
        uniform sampler2D uPhoto;
        uniform vec4 uFrame;
        uniform float uTop;
        const vec3 LUMA = vec3(0.3, 0.55, 0.15);
        void main() {
          /* На крутых стенках место в картинке сдвигается с глубиной, иначе породу растянуло бы в полосы. */
          vec2 spot = vSpot.xy - uFrame.xy, wall = spot + vec2(0.6, 0.8) * (uTop - vSpot.z);
          vec3 ore = mix(texture2D(uPhoto, spot / uFrame.zw).rgb, texture2D(uPhoto, wall / uFrame.zw).rgb, smoothstep(0.55, 0.8, length(normalize(vFace).xy)));`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        diffuseColor.rgb *= ore * vec3(1.25, 1.2, 1.35);`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        float flake = smoothstep(0.35, 0.8, dot(ore, LUMA));
        roughnessFactor = mix(0.72, 0.34, flake);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          float h = dot(ore, LUMA);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          float unit = length(sx) / max(length(dFdx(vSpot)), 1e-6);
          vec2 slope = clamp(vec2(dFdx(h), dFdy(h)) * 0.1 * unit, -0.5 * length(sx), 0.5 * length(sx));
          normal = normalize(abs(det) * normal - sign(det) * (slope.x * r1 + slope.y * r2));
        }`);
  };
  material.customProgramCacheKey = () => "rock";
  return material;
}

/**
 * Болдер-опал: на тёмной основе пятна цвета. Каждое пятно отражает свою длину волны, и она меняется с углом взгляда,
 * поэтому при повороте пятна вспыхивают и гаснут. Тон 1 — молочный кабошон почти без игры.
 */
export function createOpal(): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true });
  return stoneShader(material, `
        float milky = smoothstep(0.9, 0.98, vTone);
        float light = smoothstep(0.55, 0.75, vTone);
        diffuseColor.rgb *= mix(mix(vec3(0.012, 0.018, 0.05), vec3(0.16, 0.24, 0.28), light), vec3(0.5, 0.56, 0.5), milky);`, `{
          vec3 seen = normalize(vViewPosition);
          vec3 warp = vec3(layers(vSpot * 0.9), layers(vSpot * 0.9 + 21.0), 0.0) * 1.6;
          vec3 cell = floor(vSpot * 1.3 + warp * 2.0), at = fract(vSpot * 1.3 + warp * 2.0);
          vec3 lean = vec3(grainHash(cell + 3.0), grainHash(cell + 13.0), grainHash(cell + 29.0)) - 0.5;
          vec3 plate = normalize(normal + 0.9 * normalize(vTurn * lean + 1e-5) * length(lean));
          float turn = dot(plate, seen);
          vec2 rim = smoothstep(0.0, 0.18, at.xy) * smoothstep(0.0, 0.18, 1.0 - at.xy);
          /* 0 синий, 0,5 зелёный, 1 красный. */
          float wave = clamp(vTone * 1.05 + 0.55 * (turn - 0.8) + 0.42 * (grainHash(cell + 41.0) - 0.42) + 0.2 * (layers(vSpot * 1.7) - 0.5), 0.0, 1.0);
          vec3 hue = mix(vec3(0.02, 0.09, 0.85), vec3(0.0, 0.55, 0.6), smoothstep(0.05, 0.3, wave));
          hue = mix(hue, vec3(0.08, 0.75, 0.16), smoothstep(0.3, 0.5, wave));
          hue = mix(hue, vec3(0.95, 0.5, 0.06), smoothstep(0.62, 0.8, wave));
          hue = mix(hue, vec3(0.9, 0.08, 0.05), smoothstep(0.84, 1.0, wave));
          float flash = smoothstep(0.62, 0.98, turn) * mix(0.35, 1.0, rim.x * rim.y) * smoothstep(0.3, 0.6, layers(vSpot * 1.1 + 7.0));
          outgoingLight += hue * flash * 1.1 * (1.0 - 0.93 * milky) * uStudio;
        }`);
}

/** Подобраны так, чтобы в свете этой студии эмаль совпала с фотографиями Copine. */
const ENAMEL_COLORS: Record<EnamelColor, number> = {
  burgundy: 0x682e36, navy: 0x2e3b5d, brown: 0x4a3431, white: 0xededea, grey: 0x99a7ae,
};

/** Горячая эмаль: цвет в глубине, сверху стекло. Слой в файлах местами открытый, поэтому две стороны. */
/** Мягкие носоупоры: мутный светлый силикон, слегка просвечивает. */
export function createSilicone(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe9ecee, metalness: 0, roughness: 0.38, transparent: true, opacity: 0.62, vertexColors: true,
  });
}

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
