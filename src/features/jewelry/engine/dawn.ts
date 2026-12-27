import * as THREE from "three";

/**
 * Появление из темноты: один тонкий вертикальный луч идёт сзади, сбоку справа и спереди, за ним открывается весь свет студии.
 * Светильники лежат в карте отражений и сами двигаться не могут, поэтому луч и темноту считаем в шейдере.
 */
const lamp = {
  uLamp: { value: new THREE.Vector3(0, 0, -1) },
  uLampPower: { value: 0 },
  uEdge: { value: new THREE.Vector2(0, 1) },
  uRim: { value: 0 },
  uStudio: { value: 1 },
  uStones: { value: 1 },
};

/** Луч стоит рядом с изделием, а не в бесконечности: иначе плоская площадка вспыхивает целиком, а не полосой. */
const LAMP = `
  uniform vec3 uLamp; uniform float uLampPower; uniform float uStudio;
  float beam(vec3 from, vec3 dir, float width){
    vec2 to = normalize(uLamp.xz * 1.7 - from.xz);
    float off = (dir.x * to.y - dir.z * to.x) / width;
    return exp(-off * off) * smoothstep(0.02, 0.2, dot(dir.xz, to)) * (1.0 - smoothstep(0.97, 0.998, abs(dir.y)));
  }
  vec3 dawn(vec3 light, vec3 dir){
    return light * uStudio + vec3(0.96, 0.99, 1.0) * uLampPower * beam(vec3(0.0), normalize(dir), 0.12);
  }`;

/** Контур только с той стороны, где луч. Считаем по гладкой нормали: фактура металла иначе рассыпает его на блики. */
const RIM = `
  uniform float uRim; uniform vec2 uEdge;
  vec3 flatNormal = vec3(0.0, 0.0, 1.0);
  vec3 ray(vec3 viewDir, vec3 dir, float rough){
    vec3 at = cameraPosition - vViewPosition * mat3(viewMatrix);
    float edge = 1.0 - clamp(dot(flatNormal, viewDir), 0.0, 1.0);
    float side = smoothstep(0.25, 0.9, dot(normalize(flatNormal.xy + 1e-5), uEdge));
    /* На звене цепи нормаль поворачивает за пару пикселей: луч там шире и мягче, иначе он рассыпается на точки. */
    float fine = min(length(fwidth(flatNormal)), 1.0);
    return vec3(0.96, 0.99, 1.0) * (uLampPower / (1.0 + 2.0 * fine) * beam(at, dir, 0.035 + 0.1 * rough + 0.4 * fine) + uRim * smoothstep(0.74, 0.96, edge) * side);
  }`;

const ENV = THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace("return PI * envMapColor.rgb * envMapIntensity;", "return PI * envMapColor.rgb * envMapIntensity * uStudio;")
  .replace("return envMapColor.rgb * envMapIntensity;", "return envMapColor.rgb * envMapIntensity * uStudio + ray(viewDir, reflectVec, roughness);");

/** Подключает лампу к металлу, эмали и жемчугу. */
export function underLamp<T extends THREE.Material>(material: T): T {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    Object.assign(shader.uniforms, lamp);
    /* У края треугольника цвет вершины бывает меньше нуля, и точка вспыхивает цветным пятном. */
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <color_pars_fragment>", "#include <color_pars_fragment>\n#define vColor clamp(vColor, 0.0, 1.0)")
      .replace("#include <envmap_physical_pars_fragment>", `${LAMP}\n${RIM}\n${ENV}`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nflatNormal = normal;");
  };
  material.customProgramCacheKey = () => `lamp-${key}`;
  return material;
}

/** Камни считают свет сами: им нужны те же переменные и функция dawn(). */
export const lampUniforms = lamp;
export const lampShader = LAMP;

/** t = 0 — темнота, t = 1 — обычный свет студии. */
export function setDawn(t: number): void {
  const { smoothstep, lerp, degToRad } = THREE.MathUtils;
  /* 180 — точно сзади, 90 — справа, 0 — со стороны зрителя. */
  const turn = degToRad(lerp(172, 4, THREE.MathUtils.clamp((t - 0.14) / 0.62, 0, 1)));
  lamp.uLamp.value.set(Math.sin(turn), 0, Math.cos(turn));
  lamp.uLampPower.value = 5 * smoothstep(t, 0.14, 0.26) * (1 - smoothstep(t, 0.7, 0.92));
  /* Контур переходит с верхнего края на правый и гаснет, когда луч выходит вбок. */
  const edge = degToRad(lerp(75, 10, smoothstep(t, 0.05, 0.4)));
  lamp.uEdge.value.set(Math.cos(edge), Math.sin(edge));
  lamp.uRim.value = 4 * smoothstep(t, 0.03, 0.18) * (1 - smoothstep(t, 0.28, 0.5));
  /* Камни загораются после металла: иначе в темноте они висят без оправы. */
  lamp.uStones.value = smoothstep(t, 0.56, 0.78);
  lamp.uStudio.value = Math.pow(smoothstep(t, 0.6, 1), 1.6);
}

/** Сколько засвета и размытия даёт объектив: пока виден один контур, кадр резкий и чистый. */
export function lensAt(t: number): number {
  return THREE.MathUtils.smoothstep(t, 0.6, 0.97);
}
