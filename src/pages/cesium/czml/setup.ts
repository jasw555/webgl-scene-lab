import { ClockRange, CzmlDataSource, JulianDate } from "cesium";
import type { Viewer } from "cesium";
import { preserveDataClock } from "./dataClock";
import { createCzmlSample, CZML_START, CZML_STOP } from "./vehicle";
import type { ExampleSession } from "@/shared/cesium/types";
import { focusArea } from "@/shared/cesium/effects/camera";

/** 使用真实 CZML 文档时钟驱动插值轨迹，退出时归还 Viewer 的时钟及实体跟随状态。 */
export async function setup(viewer: Viewer, report: (message: string) => void): Promise<ExampleSession> {
  const source = await CzmlDataSource.load(createCzmlSample());
  if (viewer.isDestroyed()) return {};
  // Viewer 默认自动跟踪新数据源时钟，所以快照必须在 add 之前保存。
  const restoreClock = preserveDataClock(viewer.clock);
  const originalClockSource = viewer.clockTrackedDataSource;
  const originalTrackedEntity = viewer.trackedEntity;
  const originalRenderMode = viewer.scene.requestRenderMode;
  await viewer.dataSources.add(source);
  if (viewer.isDestroyed()) return {};
  let disposed = false;
  const start = JulianDate.fromIso8601(CZML_START);
  viewer.clock.startTime = JulianDate.clone(start);
  viewer.clock.stopTime = JulianDate.fromIso8601(CZML_STOP);
  viewer.clock.currentTime = JulianDate.clone(start);
  viewer.clock.clockRange = ClockRange.LOOP_STOP;
  viewer.clock.multiplier = 1;
  viewer.clock.shouldAnimate = true;
  viewer.scene.requestRenderMode = false;
  const active = (): boolean => !disposed && !viewer.isDestroyed();
  focusArea(viewer);
  report(`已通过 CzmlDataSource 加载 ${source.entities.values.length} 条合成巡检轨迹；CZML 时钟周期为 120 秒。`);
  return {
    actions: [
      { label: "暂停 / 继续", pressed: (): boolean => viewer.clock.shouldAnimate, run: (): void => {
        if (!active()) return;
        viewer.clock.shouldAnimate = !viewer.clock.shouldAnimate;
        // 暂停后恢复按需渲染，避免静止轨迹仍持续占用 GPU；相机操作会自行请求下一帧。
        viewer.scene.requestRenderMode = viewer.clock.shouldAnimate ? false : originalRenderMode;
        viewer.scene.requestRender();
        report(viewer.clock.shouldAnimate ? "CZML 合成轨迹正在回放。" : "CZML 时钟已暂停，仍可拖动视角或跳转时间。");
      } },
      { label: "跟随 / 总览", pressed: (): boolean => !!viewer.trackedEntity, run: (): void => {
        if (!active()) return;
        viewer.trackedEntity = viewer.trackedEntity ? undefined : source.entities.getById("vehicle-0");
        if (!viewer.trackedEntity) focusArea(viewer);
      } },
      { label: "重新回放", run: (): void => {
        if (!active()) return;
        viewer.clock.currentTime = JulianDate.clone(start);
        viewer.clock.shouldAnimate = true;
        viewer.scene.requestRenderMode = false;
      } },
    ],
    sliders: [
      { id: "czml-speed", label: "时钟倍率", min: 0.2, max: 5, step: 0.2, value: 1, unit: "×", onChange: (value: number): void => { if (active()) viewer.clock.multiplier = value; } },
      { id: "czml-seek", label: "跳转到第几秒", min: 0, max: 119, step: 1, value: 0, unit: "s", onChange: (value: number): void => {
        if (active()) {
          viewer.clock.currentTime = JulianDate.addSeconds(start, value, new JulianDate());
          viewer.scene.requestRender();
        }
      } },
    ],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (viewer.isDestroyed()) return;
      if (!viewer.trackedEntity || source.entities.contains(viewer.trackedEntity)) viewer.trackedEntity = originalTrackedEntity;
      viewer.dataSources.remove(source, true);
      // 移除数据源也可能触发自动时钟切换，应在集合清理后恢复原时钟来源和完整配置。
      viewer.clockTrackedDataSource = originalClockSource;
      restoreClock();
      viewer.scene.requestRenderMode = originalRenderMode;
      viewer.scene.requestRender();
    },
  };
}
