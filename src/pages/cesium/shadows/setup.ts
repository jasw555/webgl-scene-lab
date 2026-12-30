import { JulianDate, ShadowMode, type Viewer } from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus } from "@/shared/cesium/effects/camera";
import { createDistrict } from "@/shared/cesium/effects/district";

/** 固定 UTC 日期并换算北京时间，实际阴影使用 Cesium 太阳方向；退出恢复用户时钟。 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const district = createDistrict(viewer);
  const scene = viewer.scene;
  const original = { shadows: viewer.shadows, terrain: viewer.terrainShadows, lighting: scene.globe.enableLighting,
    time: JulianDate.clone(viewer.clock.currentTime), animate: viewer.clock.shouldAnimate,
    soft: viewer.shadowMap.softShadows, distance: viewer.shadowMap.maximumDistance };
  viewer.shadows = true;
  viewer.terrainShadows = ShadowMode.RECEIVE_ONLY;
  viewer.shadowMap.softShadows = true;
  viewer.shadowMap.maximumDistance = 10_000;
  scene.globe.enableLighting = true;
  viewer.clock.shouldAnimate = false;
  const midnight = JulianDate.fromIso8601("2026-06-20T16:00:00Z");
  let hour = 9;
  let running = false;
  let disposed = false;
  let previous = performance.now();
  const setTime = (): void => {
    if (disposed || viewer.isDestroyed()) return;
    viewer.clock.currentTime = JulianDate.addSeconds(midnight, hour * 3600, new JulianDate());
    scene.requestRender();
  };
  const status = (): void => report(`2026-06-21 · 北京时间 ${Math.floor(hour).toString().padStart(2, "0")}:${Math.floor(hour % 1 * 60).toString().padStart(2, "0")} · 武汉。${running ? "正在播放日照变化" : "拖动时间查看阴影"}。`);
  let lastMinute = -1;
  const removeFrame = scene.preUpdate.addEventListener((): void => {
    if (disposed || viewer.isDestroyed()) return;
    const now = performance.now();
    const delta = Math.min((now - previous) / 1000, 0.1); previous = now;
    if (!running) return;
    hour += delta / 8;
    if (hour > 18) hour = 6;
    setTime();
    const minute = Math.floor(hour * 60);
    if (minute !== lastMinute) { lastMinute = minute; status(); }
  });
  setTime(); status(); focus(viewer, .25, district.center, 3100, -0.65);
  return { actions: [
    { label: "播放 / 暂停日照", pressed: (): boolean => running, run: (): void => { if (disposed || viewer.isDestroyed()) return; running = !running; previous = performance.now(); status(); } },
    { label: "阴影开关", pressed: (): boolean => viewer.shadows, run: (): void => { if (disposed || viewer.isDestroyed()) return; viewer.shadows = !viewer.shadows; scene.requestRender(); report(viewer.shadows ? "日照阴影已开启。" : "日照阴影已关闭。"); } },
    { label: "重置视角", run: (): void => focus(viewer, .25, district.center, 3100, -0.65) },
  ], sliders: [{ id: "sun-hour", label: "北京时间", min: 6, max: 18, step: 0.25, value: 9, unit: "h", onChange: (value: number): void => { hour = value; running = false; setTime(); status(); } }], dispose: (): void => {
    if (disposed) return; disposed = true; removeFrame();
    if (!viewer.isDestroyed()) {
      viewer.shadows = original.shadows; viewer.terrainShadows = original.terrain;
      viewer.shadowMap.softShadows = original.soft; viewer.shadowMap.maximumDistance = original.distance;
      scene.globe.enableLighting = original.lighting;
      viewer.clock.currentTime = original.time; viewer.clock.shouldAnimate = original.animate;
    }
    removeEntities(viewer, district.entities);
  } };
}
