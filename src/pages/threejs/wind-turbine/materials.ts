// 风机材质和光照改编自 screen-picture-demo，许可见 public/licenses/wind-turbine.txt。
import * as T from "three";

/** 用小尺寸摄影棚渐变作为金属环境反射，避免加载外部 HDR。 */
export function studioEnvironment(): T.CanvasTexture {
  const studio = document.createElement("canvas");
  studio.width = 512;
  studio.height = 256;
  const sx = studio.getContext("2d");
  if (!sx) throw new Error("无法初始化环境贴图");
  const sg = sx.createLinearGradient(0, 0, 0, 256);
  sg.addColorStop(0, "#b8c9e5");
  sg.addColorStop(0.28, "#3d526b");
  sg.addColorStop(0.48, "#1c293c");
  sg.addColorStop(0.7, "#17212e");
  sg.addColorStop(1, "#263746");
  sx.fillStyle = sg;
  sx.fillRect(0, 0, 512, 256);
  sx.fillStyle = "#dce7ef";
  sx.fillRect(90, 30, 30, 100);
  sx.fillStyle = "#819cae";
  sx.fillRect(350, 45, 45, 85);
  const envTex = new T.CanvasTexture(studio);
  envTex.mapping = T.EquirectangularReflectionMapping;
  return envTex;
}

export interface TurbineMaterials {
  materials: Record<"alloy" | "silver" | "dark" | "black" | "bronze" | "teal" | "ceramic" | "copper", T.MeshStandardMaterial>;
  glass: T.ShaderMaterial;
  bladeGlass: T.ShaderMaterial;
  wireMaterial: T.LineBasicMaterial;
  outlineMat: T.LineBasicMaterial;
  uWire: { value: number };
}

export function createMaterials(): TurbineMaterials {
  const materials = {
    alloy: new T.MeshStandardMaterial({ color: 0xb5c2ca, metalness: 0.8, roughness: 0.3 }),
    silver: new T.MeshStandardMaterial({ color: 0xd6e1df, metalness: 0.6, roughness: 0.26 }),
    dark: new T.MeshStandardMaterial({ color: 0x304351, metalness: 0.78, roughness: 0.38 }),
    black: new T.MeshStandardMaterial({ color: 0x17232e, metalness: 0.55, roughness: 0.48 }),
    bronze: new T.MeshStandardMaterial({ color: 0xb1a98a, metalness: 0.74, roughness: 0.34 }),
    teal: new T.MeshStandardMaterial({
      color: 0x61c4cd,
      metalness: 0.58,
      roughness: 0.3,
      emissive: 0x0c343c,
      emissiveIntensity: 0.5,
    }),
    ceramic: new T.MeshStandardMaterial({ color: 0xc2d6df, metalness: 0.34, roughness: 0.38 }),
    copper: new T.MeshStandardMaterial({ color: 0xc38960, metalness: 0.8, roughness: 0.3 }),
  };
  const uWire = { value: 0 };
  const glass = new T.ShaderMaterial({
    uniforms: { uOpacity: { value: 0.25 }, uWire },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 vN, vV;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vN = normalize(normalMatrix * normal);
        vV = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float uOpacity, uWire;
      varying vec3 vN, vV;
      varying vec2 vUv;
      float line(vec2 q) {
        vec2 d = abs(fract(q + .5) - .5) / max(fwidth(q), vec2(.0001));
        return 1. - smoothstep(0., .65, min(d.x, d.y));
      }
      void main() {
        vec3 N = normalize(vN), V = normalize(vV);
        float f = pow(max(0., 1. - abs(dot(N, V))), 2.6);
        float grid = line(vUv * vec2(22., 14.));
        float stripe = pow(max(0., dot(N, normalize(vec3(-.2, .9, .4)))), 14.);
        vec3 c = vec3(.47, .57, .68) * .48 + vec3(.79, .9, 1.) * f * .9
                 + vec3(.54, .66, .77) * grid * .28 + stripe * .32;
        float a = uOpacity + f * .43 + grid * .09 + stripe * .12;
        gl_FragColor = vec4(mix(c, vec3(.2,.75,.86) * (grid + f), uWire),
                            mix(a, grid * .4 + f * .35, uWire));
      }`,
  });
  const bladeGlass = glass.clone();
  bladeGlass.uniforms = { uOpacity: { value: 0.16 }, uWire };
  const wireMaterial = new T.LineBasicMaterial({
    color: 0xa0c3d2,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const outlineMat = new T.LineBasicMaterial({
    color: 0xcbe6ee,
    transparent: true,
    opacity: 0.54,
  });
  return { materials, glass, bladeGlass, wireMaterial, outlineMat, uWire };
}
