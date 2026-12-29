import {
  Cartesian3, Color, ConstantProperty, Entity, PolylineArrowMaterialProperty, PolylineDashMaterialProperty,
  PolylineGlowMaterialProperty, Viewer,
} from "cesium";
import { viewChina } from "@/shared/cesium/sampleData";
import type { ExampleSession } from "@/shared/cesium/types";

const CYAN = Color.fromCssColorString("#58dac9");
const ORANGE = Color.fromCssColorString("#ffad66");

/** 三条线复用相同的三点抬高结构，对比屏幕像素线宽以及发光、虚线和箭头材质。 */
export function setup(viewer: Viewer): ExampleSession {
  const materials = [new PolylineGlowMaterialProperty({ color: CYAN, glowPower: 0.25 }), new PolylineDashMaterialProperty({ color: ORANGE, dashLength: 20 }), new PolylineArrowMaterialProperty(Color.SKYBLUE)];
  const lines = materials.map((material, index: number): Entity => viewer.entities.add({
    name: ["发光线", "虚线", "箭头线"][index],
    // 每组三元组为经度 °、纬度 °、椭球高程 m；抬高中间点形成可见的空间折线。
    polyline: { positions: Cartesian3.fromDegreesArrayHeights([105, 31 - index * 2, 10_000, 111, 33 - index * 2, 120_000, 118, 31 - index * 2, 10_000]), width: 8, material },
  }));
  viewChina(viewer);
  return { sliders: [{ id: "width", label: "线宽", min: 2, max: 20, step: 1, value: 8, unit: "px", onChange: (value: number): void => { for (const line of lines) if (line.polyline) line.polyline.width = new ConstantProperty(value); } }] };
}
