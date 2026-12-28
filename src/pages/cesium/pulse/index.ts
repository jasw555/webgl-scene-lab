import { CallbackProperty, Cartesian3, Color, ColorMaterialProperty, Viewer, type Entity } from "cesium";
import { addCityLabels, DEMO_CITIES, viewChina } from "../../../shared/cesium/sampleData.ts";
import type { ExampleSession } from "@/shared/cesium/types";
import { advanceFlylineTime } from "../../../shared/cesium/flylineMath.ts";

export function setup(viewer: Viewer): ExampleSession {
  let speed = 1;
  let elapsed = 0;
  let previous = performance.now();
  let disposed = false;
  const entities: Entity[] = [];
  for (const [index, city] of DEMO_CITIES.entries()) {
    const phase = (): number => (elapsed / 3 + index * 0.17) % 1;
    const radius = new CallbackProperty((): number => 5000 + phase() * 180_000, false);
    entities.push(viewer.entities.add({ position: Cartesian3.fromDegrees(city.longitude, city.latitude), ellipse: { semiMajorAxis: radius, semiMinorAxis: radius, height: 2000, material: new ColorMaterialProperty(new CallbackProperty((): Color => Color.CYAN.withAlpha((1 - phase()) * 0.65), false)) } }));
  }
  entities.push(...addCityLabels(viewer));
  viewChina(viewer);
  // 只把新一帧的时间乘以速度，调速不再重新缩放全部历史时间而导致圆环跳变。
  // 自己请求动画帧，不修改太阳/轨迹共用的 Cesium Clock；后台恢复也限制大步长。
  const removeFrame = viewer.scene.preUpdate.addEventListener((): void => {
    if (disposed || viewer.isDestroyed()) return;
    const now = performance.now();
    elapsed = advanceFlylineTime(elapsed, (now - previous) / 1000, speed, false);
    previous = now;
    viewer.scene.requestRender();
  });
  return { sliders: [{ id: "speed", label: "扩散速度", min: 0.2, max: 3, step: 0.1, value: 1, unit: "×", onChange: (value: number): void => { if (!disposed) speed = value; } }], dispose: (): void => {
    if (disposed) return;
    disposed = true;
    removeFrame();
    if (!viewer.isDestroyed()) {
      entities.forEach((entity: Entity): void => { viewer.entities.remove(entity); });
      viewer.scene.requestRender();
    }
  } };
}
