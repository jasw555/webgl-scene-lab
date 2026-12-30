import { SceneMode, type Viewer } from "cesium";
import { addCityLabels, viewChina } from "@/shared/cesium/sampleData";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  addCityLabels(viewer);
  viewChina(viewer);
  // 过渡期间 Cesium 只暴露 MORPHING，按钮显示当前选择的目标模式。
  let target = viewer.scene.mode;
  return { actions: [
    { label: "三维地球", pressed: (): boolean => target === SceneMode.SCENE3D, run: (): void => {
      viewer.scene.morphTo3D(1); target = SceneMode.SCENE3D; report("当前目标：三维地球。拖动旋转，滚轮缩放。");
    } },
    { label: "二维地图", pressed: (): boolean => target === SceneMode.SCENE2D, run: (): void => {
      viewer.scene.morphTo2D(1); target = SceneMode.SCENE2D; report("当前目标：二维地图。拖动平移，滚轮缩放。");
    } },
    { label: "哥伦布视图", pressed: (): boolean => target === SceneMode.COLUMBUS_VIEW, run: (): void => {
      viewer.scene.morphToColumbusView(1); target = SceneMode.COLUMBUS_VIEW; report("当前目标：哥伦布视图，使用倾斜的地图平面。");
    } },
  ] };
}
