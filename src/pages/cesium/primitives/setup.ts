import { BlendOption, Cartesian3, Color, PointPrimitiveCollection } from "cesium";
import type { Viewer } from "cesium";
import { createSamplePoints } from "@/shared/cesium/dataSamples";
import type { SamplePoint } from "@/shared/cesium/dataSamples";
import type { ExampleSession } from "@/shared/cesium/types";

/**
 * 大批量静态点用 PointPrimitiveCollection 绘制，省去逐实体属性系统的开销。
 * 只有数量变化重建集合；颜色、尺寸变化直接修改已有 primitive，保留点位与标识。
 */
export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  const points = new PointPrimitiveCollection({ blendOption: BlendOption.OPAQUE });
  viewer.scene.primitives.add(points);
  let disposed = false;
  let count = 10_000;
  let pixelSize = 3;
  let classified = true;
  let samples: SamplePoint[] = [];
  const active = (): boolean => !disposed && !viewer.isDestroyed();
  const colorFor = (value: number): Color => classified ? Color.fromHsl(0.58 - value * 0.0054, 0.85, 0.56, 1) : Color.AQUAMARINE;
  const rebuild = (): void => {
    if (!active()) return;
    points.removeAll();
    samples = createSamplePoints(count, false);
    for (const sample of samples) points.add({
      id: sample.id, position: Cartesian3.fromDegrees(sample.longitude, sample.latitude, 3000),
      pixelSize, color: colorFor(sample.value),
    });
    viewer.scene.requestRender();
    report(`已批量绘制 ${count.toLocaleString()} 个合成点。${classified ? "蓝→黄→红表示模拟强度由低到高。" : "当前为统一颜色。"}`);
  };
  const overview = (): void => { if (active()) viewer.camera.setView({ destination: Cartesian3.fromDegrees(112, 29.5, 800_000) }); };
  rebuild();
  overview();
  return {
    actions: [
      { label: "属性着色 / 单色", pressed: (): boolean => classified, run: (): void => {
        if (!active()) return;
        classified = !classified;
        for (let index = 0; index < samples.length; index += 1) points.get(index).color = colorFor(samples[index].value);
        report(classified ? "颜色按合成强度属性渐变，红色代表较高数值。" : "所有点使用同一种青绿色。");
        viewer.scene.requestRender();
      } },
      { label: "批量点总览", run: overview },
    ],
    sliders: [
      { id: "primitive-count", label: "批量点数量", min: 1000, max: 30_000, step: 1000, value: count, onChange: (value: number): void => { count = value; rebuild(); } },
      { id: "primitive-size", label: "点尺寸", min: 1, max: 8, step: 0.5, value: pixelSize, unit: "px", onChange: (value: number): void => {
        if (!active()) return;
        pixelSize = value;
        for (let index = 0; index < points.length; index += 1) points.get(index).pixelSize = value;
        viewer.scene.requestRender();
      } },
    ],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      samples = [];
      // PrimitiveCollection 默认拥有子项；remove 会销毁点集合的 GPU 缓冲，无需再手动 destroy。
      if (!viewer.isDestroyed()) viewer.scene.primitives.remove(points);
    },
  };
}
