import {
  Cartesian3, ClockRange, ClockStep, Color, JulianDate, SampledPositionProperty, Viewer, type Entity,
} from "cesium";
import { addCityLabels, DEMO_CITIES, viewChina } from "../../../shared/cesium/sampleData.ts";
import type { ExampleSession } from "@/shared/cesium/types";

/** 用真实采样时间驱动 Entity.position；保存时钟范围，避免会话退出后残留回放配置。 */
export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  const clock = viewer.clock;
  const original = { start: JulianDate.clone(clock.startTime), stop: JulianDate.clone(clock.stopTime), current: JulianDate.clone(clock.currentTime), range: clock.clockRange, step: clock.clockStep, multiplier: clock.multiplier, animate: clock.shouldAnimate, render: viewer.scene.requestRenderMode, tracked: viewer.trackedEntity };
  let disposed = false;
  const start = JulianDate.clone(viewer.clock.currentTime);
  const position = new SampledPositionProperty();
  const route = [DEMO_CITIES[0], DEMO_CITIES[1], DEMO_CITIES[2], DEMO_CITIES[3], DEMO_CITIES[4], DEMO_CITIES[0]];
  route.forEach((city, index: number): void => position.addSample(JulianDate.addSeconds(start, index * 12, new JulianDate()), Cartesian3.fromDegrees(city.longitude, city.latitude, 180_000)));
  viewer.clock.startTime = JulianDate.clone(start);
  viewer.clock.stopTime = JulianDate.addSeconds(start, 60, new JulianDate());
  viewer.clock.clockRange = ClockRange.LOOP_STOP;
  // 航程的 60 秒按真实耗时推进，不能继承外部 TICK_DEPENDENT 的“每帧一步”。
  viewer.clock.clockStep = ClockStep.SYSTEM_CLOCK_MULTIPLIER;
  viewer.clock.multiplier = 1;
  viewer.clock.shouldAnimate = true;
  viewer.scene.requestRenderMode = false;
  const aircraft = viewer.entities.add({ name: "模拟飞行器", position, point: { pixelSize: 14, color: Color.ORANGE, outlineWidth: 3, outlineColor: Color.WHITE }, path: { width: 3, leadTime: 0, trailTime: 60, material: Color.CYAN, resolution: 1 } });
  const guide = viewer.entities.add({ polyline: { positions: route.map((city): Cartesian3 => Cartesian3.fromDegrees(city.longitude, city.latitude, 180_000)), width: 1, material: Color.WHITE.withAlpha(0.3) } });
  const labels = addCityLabels(viewer);
  viewChina(viewer);
  return { actions: [
    { label: "暂停 / 继续", pressed: (): boolean => clock.shouldAnimate, run: (): void => { if (disposed || viewer.isDestroyed()) return; clock.shouldAnimate = !clock.shouldAnimate; viewer.scene.requestRenderMode = clock.shouldAnimate ? false : original.render; viewer.scene.requestRender(); report(clock.shouldAnimate ? "演示航线正在回放。" : "回放已暂停。"); } },
    { label: "跟随 / 总览", pressed: (): boolean => !!viewer.trackedEntity, run: (): void => { if (disposed || viewer.isDestroyed()) return; viewer.trackedEntity = viewer.trackedEntity ? undefined : aircraft; if (!viewer.trackedEntity) viewChina(viewer); } },
    { label: "从头播放", run: (): void => { if (disposed || viewer.isDestroyed()) return; clock.currentTime = JulianDate.clone(start); clock.shouldAnimate = true; viewer.scene.requestRenderMode = false; } },
  ], sliders: [{ id: "speed", label: "回放速度", min: 0.2, max: 5, step: 0.2, value: 1, unit: "×", onChange: (value: number): void => { if (!disposed && !viewer.isDestroyed()) clock.multiplier = value; } }], dispose: (): void => {
    if (disposed) return;
    disposed = true;
    if (viewer.isDestroyed()) return;
    viewer.trackedEntity = original.tracked;
    [aircraft, guide, ...labels].forEach((entity: Entity): void => { viewer.entities.remove(entity); });
    clock.startTime = original.start; clock.stopTime = original.stop; clock.currentTime = original.current;
    clock.clockRange = original.range; clock.multiplier = original.multiplier; clock.shouldAnimate = original.animate;
    // SYSTEM_CLOCK 的 setter 会重设当前系统时间、倍率和播放状态，因此最后恢复模式。
    clock.clockStep = original.step;
    viewer.scene.requestRenderMode = original.render;
    viewer.scene.requestRender();
  } };
}
