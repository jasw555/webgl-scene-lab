import { Material, type Color } from "cesium";

export interface TrailUniforms {
  head: number;
  tailLength: number;
  intensity: number;
}

// s 控制沿线尾迹，t 控制横向光晕；尾巴收细并衰减，亮头保留细白芯。
const TRAIL_SHADER = `
czm_material czm_getMaterial(czm_materialInput materialInput)
{
    czm_material material = czm_getDefaultMaterial(materialInput);
    float lag = head - materialInput.st.s;
    float remaining = clamp(1.0 - lag / tailLength, 0.0, 1.0);
    float visible = step(0.0, lag) * step(lag, tailLength);
    float tail = pow(remaining, 1.7);
    float taper = mix(0.18, 1.0, pow(remaining, 0.6));
    float across = abs(materialInput.st.t - 0.5) * 2.0 / taper;
    float core = exp(-across * across * 92.0);
    float halo = exp(-across * across * 5.5);
    float headLight = exp(-lag * lag * 9000.0);
    vec3 tint = mix(color.rgb, vec3(0.92, 1.0, 1.0), core * 0.72 + headLight * 0.2);
    material.diffuse = vec3(0.0);
    material.emission = tint * (0.85 + intensity * 0.4 + headLight * 0.55);
    material.alpha = min(1.0, visible * tail * (core * 0.9 + halo * 0.48) * intensity) * color.a;
    return material;
}`;

function isTrailUniforms(value: unknown): value is TrailUniforms {
  return typeof value === "object" && value !== null
    && "head" in value && typeof value.head === "number"
    && "tailLength" in value && typeof value.tailLength === "number"
    && "intensity" in value && typeof value.intensity === "number";
}

export function createTrail(color: Color): { material: Material; uniforms: TrailUniforms } {
  const material = new Material({
    strict: true,
    translucent: true,
    fabric: { type: "WebGLMigrationTrail", uniforms: { color, head: 0, tailLength: 0.32, intensity: 1.25 }, source: TRAIL_SHADER },
  });
  const uniforms: unknown = material.uniforms;
  if (!isTrailUniforms(uniforms)) {
    material.destroy();
    throw new Error("飞线材质参数初始化失败。");
  }
  return { material, uniforms };
}
