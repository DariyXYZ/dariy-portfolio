import * as THREE from "three";

/**
 * Появление из темноты: мягкая горизонтальная полоса света поднимается снизу вверх, за ней открывается весь свет студии.
 * Светильники лежат в карте отражений и сами двигаться не могут, поэтому полосу и темноту считаем в шейдере.
 */
const lamp = {
  uLamp: { value: new THREE.Vector3(0, 0, -1) },
  uLampPower: { value: 0 },
  uFront: { value: 2 },
  uRim: { value: 0 },
  uStudio: { value: 1 },
  uStones: { value: 1 },
  uShade: { value: 1 },
  uColor: { value: 0 },
  uSpin: { value: 0 },
  uVeil: { value: 0 },
};

/** Полоса стоит рядом с изделием, а не в бесконечности: иначе плоская площадка вспыхивает целиком. Яркая середина, по краям мягкий спад. */
const LAMP = `
  uniform vec3 uLamp; uniform float uLampPower; uniform float uStudio; uniform float uColor; uniform float uSpin; uniform float uVeil;
  const vec3 COLD = vec3(0.96, 0.99, 1.0);
  /* Тёмный металл не чернее ночного фона: силуэт в нём растворяется. */
  const vec3 DUSK = vec3(0.024);
  const float WHITE = 2.6;
  float beam(vec3 from, vec3 dir, float width){
    vec2 to = normalize(uLamp.yz * 1.8 - from.yz);
    float off = dir.y * to.y - dir.z * to.x;
    float core = off / width, glow = off / (width + 0.26);
    return (0.8 * exp(-core * core) + 0.2 * exp(-glow * glow)) * smoothstep(0.0, 0.3, dot(dir.yz, to)) * (1.0 - smoothstep(0.86, 0.99, abs(dir.x)));
  }
  /* Дневной вход: идеально белая карта с цветными пятнами. Белое изделие на белой странице не видно, по нему плывут только цветные блики. */
  float spot(vec3 d, vec3 at, float size){ return smoothstep(size, size + 0.16, dot(d, normalize(at))); }
  vec3 prism(vec3 dir){
    if (uColor <= 0.0) return vec3(1.0);
    float c = cos(uSpin), s = sin(uSpin);
    vec3 d = vec3(c * dir.x + s * dir.z, dir.y, c * dir.z - s * dir.x);
    vec3 tint = vec3(1.0);
    tint = mix(tint, vec3(1.0, 0.2, 0.55), spot(d, vec3(-0.75, 0.3, 0.6), 0.86));
    tint = mix(tint, vec3(0.1, 0.8, 0.8), spot(d, vec3(0.8, 0.45, 0.4), 0.87));
    tint = mix(tint, vec3(1.0, 0.72, 0.1), spot(d, vec3(0.2, 0.65, -0.75), 0.86));
    tint = mix(tint, vec3(0.45, 0.25, 1.0), spot(d, vec3(-0.35, -0.5, -0.8), 0.86));
    tint = mix(tint, vec3(1.0, 0.4, 0.15), spot(d, vec3(0.65, -0.55, 0.5), 0.89));
    tint = mix(tint, vec3(0.25, 0.55, 1.0), spot(d, vec3(-0.9, -0.3, -0.3), 0.88));
    return mix(vec3(1.0), tint, uColor);
  }
  /* Белое выше предела экрана, поэтому после обработки остаётся чисто белым. Пятна темнее, иначе они выцветают. */
  vec3 veiled(vec3 color, vec3 dir){
    if (uVeil <= 0.0) return color;
    vec3 tint = prism(normalize(dir));
    float stain = clamp(1.4 - 1.4 * min(tint.r, min(tint.g, tint.b)), 0.0, 1.0);
    return mix(color, tint * mix(WHITE, 1.0, stain), uVeil);
  }
  vec3 dawn(vec3 light, vec3 dir){
    return light * uStudio * prism(normalize(dir)) + DUSK * (1.0 - uStudio) + COLD * uLampPower * beam(vec3(0.0), normalize(dir), 0.16);
  }`;

/** Контур снизу, пока полоса ещё сзади. Считаем по гладкой нормали: фактура металла иначе рассыпает его на блики. */
const RIM = `
  uniform float uRim; uniform float uFront;
  vec3 flatNormal = vec3(0.0, 0.0, 1.0);
  vec3 ray(vec3 viewDir, vec3 dir, float rough){
    vec3 at = cameraPosition - vViewPosition * mat3(viewMatrix);
    float edge = 1.0 - clamp(dot(flatNormal, viewDir), 0.0, 1.0);
    float under = smoothstep(0.1, 0.9, -normalize(flatNormal.xy + 1e-5).y);
    /* На звене цепи нормаль поворачивает за пару пикселей: полоса там шире и мягче, иначе она рассыпается на точки. */
    float fine = min(length(fwidth(flatNormal)), 1.0);
    /* Свет поднимается и по самому изделию: у тонкой цепи есть все наклоны, и без этого она загорается вся сразу. */
    float lit = 1.0 - smoothstep(uFront - 0.35, uFront + 0.35, at.y);
    return DUSK * (1.0 - uStudio) + COLD * lit * (uLampPower / (1.0 + fine) * beam(at, dir, 0.09 + 0.15 * rough + 0.45 * fine) + uRim * smoothstep(0.6, 1.0, edge) * under);
  }`;

const ENV = THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace("return PI * envMapColor.rgb * envMapIntensity;", "return PI * envMapColor.rgb * envMapIntensity * uStudio;")
  .replace("return envMapColor.rgb * envMapIntensity;", "return envMapColor.rgb * envMapIntensity * uStudio * prism(reflectVec) + ray(viewDir, reflectVec, roughness);");

/** Подключает лампу к металлу, эмали и жемчугу. */
export function underLamp<T extends THREE.Material>(material: T): T {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    Object.assign(shader.uniforms, lamp);
    /* У края треугольника цвет вершины бывает меньше нуля, и точка вспыхивает цветным пятном. */
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <color_pars_fragment>", "#include <color_pars_fragment>\nuniform float uShade;\n#define vColor max(mix(vec3(1.0), clamp(vColor, 0.0, 1.0), uShade), 0.0)")
      .replace("#include <envmap_physical_pars_fragment>", `${LAMP}\n${RIM}\n${ENV}`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nflatNormal = normal;")
      .replace("#include <opaque_fragment>", "outgoingLight = veiled(outgoingLight, inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix));\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => `lamp2-${key}`;
  return material;
}

/** Камни считают свет сами: им нужны те же переменные и функция dawn(). */
export const lampUniforms = lamp;
export const lampShader = LAMP;

/** Сила запечённой тени. Днём она больше единицы: белая комната светит отовсюду, и без этого фактура сливается. */
export function setShade(amount: number): void {
  lamp.uShade.value = amount;
}

/** t = 0 — начало входа, t = 1 — обычный свет студии. Ночью изделие выходит из темноты, днём из белого. */
export function setDawn(t: number, night: boolean): void {
  const { smoothstep, lerp, degToRad } = THREE.MathUtils;
  lamp.uColor.value = night ? 0 : 1 - smoothstep(t, 0.55, 1);
  /* Сначала видны одни цветные блики, потом из белого проступает металл, последними уходят пятна. */
  lamp.uVeil.value = night ? 0 : 1 - smoothstep(t, 0.22, 0.8);
  if (!night) {
    /* Карта делает неполный оборот и тормозит вместе с изделием. */
    lamp.uSpin.value = degToRad(300) * Math.pow(1 - t, 2);
    lamp.uLampPower.value = 0;
    lamp.uRim.value = 0;
    lamp.uStones.value = 1;
    lamp.uStudio.value = 1;
    return;
  }
  /* Высота полосы: -165 — сзади снизу, -90 — под изделием, 0 — со стороны зрителя, 90 — над ним. */
  const rise = degToRad(lerp(-165, 75, THREE.MathUtils.clamp((t - 0.06) / 0.8, 0, 1)));
  lamp.uLamp.value.set(0, Math.sin(rise), Math.cos(rise));
  lamp.uLampPower.value = 1.9 * smoothstep(t, 0.06, 0.22) * (1 - smoothstep(t, 0.76, 0.98));
  lamp.uFront.value = lerp(-1.2, 1.4, THREE.MathUtils.clamp((t - 0.04) / 0.62, 0, 1));
  lamp.uRim.value = 1.1 * smoothstep(t, 0.02, 0.16) * (1 - smoothstep(t, 0.2, 0.45));
  /* Камни загораются после металла: иначе в темноте они висят без оправы. */
  lamp.uStones.value = smoothstep(t, 0.56, 0.78);
  lamp.uStudio.value = Math.pow(smoothstep(t, 0.6, 1), 1.6);
}

/** Сколько засвета и размытия даёт объектив: пока виден один контур, кадр резкий и чистый. */
export function lensAt(t: number, night: boolean): number {
  if (!night) return 1;
  return THREE.MathUtils.smoothstep(t, 0.6, 0.97);
}
