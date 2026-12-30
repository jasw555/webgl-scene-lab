import { Cartesian3, JulianDate, type Viewer } from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { focus, globeView } from "@/shared/cesium/effects/camera";

/** 分别控制天空大气、地表散射与雾，使用 UTC 时刻；这些全局环境参数退出时必须恢复。 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const scene = viewer.scene; const globe = scene.globe; const sky = scene.skyAtmosphere;
  const original = { skyShow: sky?.show, ground: globe.showGroundAtmosphere, lighting: globe.enableLighting,
    fog: scene.fog.enabled, density: scene.fog.density, globeLight: globe.atmosphereLightIntensity,
    skyLight: sky?.atmosphereLightIntensity, time: JulianDate.clone(viewer.clock.currentTime), animate: viewer.clock.shouldAnimate };
  globe.enableLighting = true; globe.showGroundAtmosphere = true;
  if (sky) sky.show = true;
  scene.fog.enabled = true;
  scene.fog.density = 0.0002;
  globe.atmosphereLightIntensity = 10;
  if (sky) sky.atmosphereLightIntensity = 10;
  viewer.clock.shouldAnimate = false;
  const day = JulianDate.fromIso8601("2026-06-21T00:00:00Z");
  viewer.clock.currentTime = JulianDate.addHours(day, 8, new JulianDate());
  let disposed = false;
  const refresh = (): void => { if (!disposed && !viewer.isDestroyed()) viewer.scene.requestRender(); };
  globeView(viewer);
  report("拉远看昼夜分界和大气边缘，拉近看雾。时间为 UTC。");
  return { actions: [
    { label: "大气开关", pressed: (): boolean => globe.showGroundAtmosphere, run: (): void => { if (disposed || viewer.isDestroyed()) return; globe.showGroundAtmosphere = !globe.showGroundAtmosphere; if (sky) sky.show = globe.showGroundAtmosphere; refresh(); } },
    { label: "地球光照开关", pressed: (): boolean => globe.enableLighting, run: (): void => { if (disposed || viewer.isDestroyed()) return; globe.enableLighting = !globe.enableLighting; refresh(); } },
    { label: "雾开关", pressed: (): boolean => scene.fog.enabled, run: (): void => { if (disposed || viewer.isDestroyed()) return; scene.fog.enabled = !scene.fog.enabled; refresh(); } },
    { label: "近地雾景", run: (): void => focus(viewer, .2, Cartesian3.fromDegrees(114.3, 30.59), 95_000, -0.14) },
    { label: "全球视角", run: (): void => globeView(viewer) },
  ], sliders: [
    { id: "atmosphere-hour", label: "UTC 时刻", min: 0, max: 24, step: 0.5, value: 8, unit: "h", onChange: (value: number): void => { if (disposed || viewer.isDestroyed()) return; viewer.clock.currentTime = JulianDate.addHours(day, value, new JulianDate()); refresh(); } },
    { id: "fog-density", label: "雾密度", min: 0, max: 3, step: 0.1, value: 1, unit: "×", onChange: (value: number): void => { if (disposed || viewer.isDestroyed()) return; scene.fog.density = 0.0002 * value; refresh(); } },
    { id: "atmosphere-light", label: "散射光强", min: 2, max: 30, step: 1, value: 10, unit: "×", onChange: (value: number): void => { if (disposed || viewer.isDestroyed()) return; globe.atmosphereLightIntensity = value; if (sky) sky.atmosphereLightIntensity = value; refresh(); } },
  ], dispose: (): void => {
    if (disposed) return; disposed = true;
    if (viewer.isDestroyed()) return;
    if (sky && original.skyShow !== undefined) sky.show = original.skyShow;
    if (sky && original.skyLight !== undefined) sky.atmosphereLightIntensity = original.skyLight;
    globe.showGroundAtmosphere = original.ground; globe.enableLighting = original.lighting; globe.atmosphereLightIntensity = original.globeLight;
    scene.fog.enabled = original.fog; scene.fog.density = original.density;
    viewer.clock.currentTime = original.time; viewer.clock.shouldAnimate = original.animate; scene.requestRender();
  } };
}
