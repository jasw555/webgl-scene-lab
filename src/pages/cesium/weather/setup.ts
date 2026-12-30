import { PostProcessStage, type Viewer } from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus } from "@/shared/cesium/effects/camera";
import { createDistrict } from "@/shared/cesium/effects/district";

// 屏幕空间效果，不与地形碰撞。按画布宽高比校正 uv，避免窄屏雨滴/雪花被拉伸。
// 哈希为各网格生成固定随机值，elapsed 控制运动，暂停时图案及时间同时冻结。
const WEATHER_SHADER = `
uniform sampler2D colorTexture;
uniform float elapsed;
uniform float density;
uniform float snowMode;
in vec2 v_textureCoordinates;
float hashCell(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float snowLayer(vec2 uv, float scale, float rate) {
  vec2 p = uv * scale + vec2(sin(elapsed * 0.25) * 0.6, elapsed * rate);
  vec2 cell = floor(p);
  vec2 offset = vec2(hashCell(cell), hashCell(cell + 4.2)) * 0.45 - 0.225;
  float flake = 1.0 - smoothstep(0.035, 0.14, length(fract(p) - 0.5 - offset));
  return flake * step(hashCell(cell + 17.0), density);
}
void main() {
  vec4 original = texture(colorTexture, v_textureCoordinates);
  vec2 uv = v_textureCoordinates;
  uv.x *= czm_viewport.z / czm_viewport.w;
  float weather = 0.0;
  if (snowMode > 0.5) {
    weather = snowLayer(uv, 18.0, 0.7) * 0.55 + snowLayer(uv, 31.0, 1.1) * 0.35 + snowLayer(uv, 47.0, 1.7) * 0.22;
  } else {
    uv.x += uv.y * 0.19;
    vec2 rain = uv * vec2(95.0, 19.0) + vec2(0.0, elapsed * 11.0);
    vec2 cell = floor(rain);
    float streak = (1.0 - smoothstep(0.01, 0.075, abs(fract(rain.x) - 0.5))) * pow(fract(rain.y), 3.0);
    weather = streak * step(hashCell(cell), density) * 0.65;
  }
  vec3 cooled = mix(original.rgb, original.rgb * vec3(0.78, 0.88, 1.0), 0.25);
  out_FragColor = vec4(mix(cooled, vec3(0.88, 0.94, 1.0), clamp(weather, 0.0, 0.9)), original.a);
}`;

export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const district = createDistrict(viewer);
  const scene = viewer.scene;
  let elapsed = 0;
  let density = 0.6;
  let snow = false;
  let running = true;
  let disposed = false;
  let previous = performance.now();
  const stage = new PostProcessStage({ name: "local-weather", fragmentShader: WEATHER_SHADER, uniforms: {
    elapsed: (): number => elapsed, density: (): number => density, snowMode: (): number => snow ? 1 : 0,
  } });
  scene.postProcessStages.add(stage);
  const status = (): void => report(`${snow ? "降雪" : "降雨"} · 密度 ${(density * 100).toFixed(0)}% · ${running ? "播放中" : "已暂停"}。`);
  const removeFrame = scene.preUpdate.addEventListener((): void => {
    if (disposed || viewer.isDestroyed()) return;
    const now = performance.now();
    const delta = Math.min((now - previous) / 1000, 0.1); previous = now;
    if (running && stage.enabled) { elapsed += delta; scene.requestRender(); }
  });
  focus(viewer, .25, district.center, 2800, -0.45); status();
  return { actions: [
    { label: "切换雨 / 雪", run: (): void => { if (disposed || viewer.isDestroyed()) return; snow = !snow; scene.requestRender(); status(); } },
    { label: "暂停 / 继续", pressed: (): boolean => running, run: (): void => { if (disposed || viewer.isDestroyed()) return; running = !running; previous = performance.now(); status(); } },
    { label: "效果开关", pressed: (): boolean => stage.enabled, run: (): void => { if (disposed || viewer.isDestroyed()) return; stage.enabled = !stage.enabled; scene.requestRender(); report(stage.enabled ? "雨雪效果已开启。" : "雨雪效果已关闭，当前显示原始场景。"); } },
    { label: "重置视角", run: (): void => focus(viewer, .25, district.center, 2800, -0.45) },
  ], sliders: [{ id: "weather-density", label: "粒子密度", min: 0.1, max: 1, step: 0.05, value: 0.6, unit: "×", onChange: (value: number): void => { if (disposed || viewer.isDestroyed()) return; density = value; scene.requestRender(); status(); } }], dispose: (): void => {
    if (disposed) return; disposed = true; removeFrame();
    if (!viewer.isDestroyed()) scene.postProcessStages.remove(stage);
    if (!stage.isDestroyed()) stage.destroy();
    removeEntities(viewer, district.entities);
  } };
}
