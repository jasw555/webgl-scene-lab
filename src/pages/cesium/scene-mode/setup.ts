import { Viewer } from "cesium";
import { addCityLabels, viewChina } from "@/shared/cesium/sampleData";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  addCityLabels(viewer);
  viewChina(viewer);
  return { actions: [
    { label: "三维地球", run: (): void => { viewer.scene.morphTo3D(1); report("当前目标：三维地球。拖动旋转，滚轮缩放。"); } },
    { label: "二维地图", run: (): void => { viewer.scene.morphTo2D(1); report("当前目标：二维地图。拖动平移，滚轮缩放。"); } },
    { label: "哥伦布视图", run: (): void => { viewer.scene.morphToColumbusView(1); report("当前目标：哥伦布视图，使用倾斜的地图平面。"); } },
  ] };
}
