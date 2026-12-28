import { ConstantProperty, Viewer } from "cesium";
import { addCityLabels, viewChina } from "@/shared/cesium/sampleData";
import type { ExampleSession } from "@/shared/cesium/types";

/**
 * 演示城市点与文字标注；所有实体由所属 Viewer 管理，本模块不创建独立 GPU 资源或异步监听器。
 * 控件写入 ConstantProperty，使 Cesium 的属性变化机制能追踪几何与材质更新。
 */
export function setup(viewer: Viewer): ExampleSession {
  addCityLabels(viewer);
  viewChina(viewer);
  return { actions: [{ label: "显示 / 隐藏标签", run: (): void => { for (const entity of viewer.entities.values) if (entity.label) entity.label.show = new ConstantProperty(!(entity.label.show?.getValue(viewer.clock.currentTime) ?? true)); } }] };
}
