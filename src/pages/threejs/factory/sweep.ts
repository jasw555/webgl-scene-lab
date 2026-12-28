/* SPDX-License-Identifier: MIT */
import * as T from "three";

interface Sweep {
  apply(material: T.MeshStandardMaterial, panel: boolean): void;
  update(mode: number, scan: boolean, time: number, dt: number): void;
  night: T.IUniform<number>;
}

const fragment = `
  uniform float uNight, uWhite, uBeam;
  varying vec2 vSweepUv;
  varying float vSweepX, vSweepY;
`;

// 使用主渲染的法线和深度绘制菲涅耳边缘与面板网格，避免再次渲染整座工厂。
const shader = `
  float edge = mix(-.055, 1.055, uNight);
  float nightMask = 1.0 - smoothstep(edge - .018, edge + .018, vSweepX);
  float split = exp(-pow(abs(vSweepX - edge) / .008, 2.0));
  float rim = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.7);
  vec3 nightColor = vec3(.002, .007, .018) + outgoingLight * vec3(.025,.064,.14);
  nightColor += vec3(.049,.48,.94) * rim * 1.3;
  #ifdef FACTORY_PANEL
    vec2 cells = vSweepUv * 8.;
    vec2 distanceToEdge = abs(fract(cells + .5) - .5) / max(fwidth(cells), vec2(.00001));
    float grid = 1.0 - smoothstep(0.0, .88, min(distanceToEdge.x, distanceToEdge.y));
    nightColor += vec3(.08,.63,1.2) * grid;
  #endif
  // 以反照率还原受光量，白模仍然保留投影、体积和轮廓。
  vec3 shade = outgoingLight / max(diffuseColor.rgb, vec3(.05));
  vec3 clay = vec3(.73,.79,.83) * dot(shade, vec3(.2126,.7152,.0722));
  outgoingLight = mix(mix(outgoingLight, clay, uWhite), nightColor, nightMask);
  outgoingLight += totalEmissiveRadiance * (uWhite + nightMask) * 2.;
  float sweep = exp(-abs(vSweepY - uBeam) * 1.6);
  outgoingLight += vec3(.08,1.43,2.16) * (sweep + split);
  #include <opaque_fragment>
`;

/** 日夜沿屏幕横向切换，巡检光带按模型的世界高度移动。停止时间时直接定位。 */
export function createBuildingSweep(): Sweep {
  const uniforms = { uNight: { value: 0 }, uWhite: { value: 0 }, uBeam: { value: -10 } };
  function apply(material: T.MeshStandardMaterial, panel: boolean): void {
    material.onBeforeCompile = (program: T.WebGLProgramParametersWithUniforms): void => {
      Object.assign(program.uniforms, uniforms);
      program.vertexShader = "varying vec2 vSweepUv; varying float vSweepX,vSweepY;\n" +
        program.vertexShader.replace("#include <project_vertex>", `
          #include <project_vertex>
          vSweepUv = uv;
          vSweepX = .5 + .5 * gl_Position.x / gl_Position.w;
          vec4 sweepVertex = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            sweepVertex = instanceMatrix * sweepVertex;
          #endif
          vSweepY = (modelMatrix * sweepVertex).y;
        `);
      program.fragmentShader = (panel ? "#define FACTORY_PANEL\n" : "") + fragment +
        program.fragmentShader.replace("#include <opaque_fragment>", shader);
    };
    material.customProgramCacheKey = (): string => panel ? "factory-panel" : "factory-surface";
  }

  function update(mode: number, scan: boolean, time: number, dt: number): void {
    const night = uniforms.uNight;
    const step = dt > 0 && time > 0 ? dt / 1.6 : 1;
    night.value = T.MathUtils.clamp(night.value + (mode === 1 ? step : -step), 0, 1);
    uniforms.uWhite.value = Number(mode === 2);
    uniforms.uBeam.value = scan ? (time * 11) % 82 - 7 : -20;
  }
  return { apply, update, night: uniforms.uNight };
}
