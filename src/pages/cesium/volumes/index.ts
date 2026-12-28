import { Cartesian3, Color, ColorMaterialProperty, ConstantProperty, Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

const CYAN = Color.fromCssColorString("#58dac9");

/** 盒体、圆锥和球的位置是几何中心；走廊由地表路径与米制宽度生成，墙体高度由各顶点给出。 */
export function setup(viewer: Viewer): ExampleSession {
  // 所有体对象有意共享一个 MaterialProperty，调整透明度会一起更新，无需逐实体替换材质。
  const material = new ColorMaterialProperty(CYAN.withAlpha(0.8));
  viewer.entities.add({ name: "盒子", position: Cartesian3.fromDegrees(112, 30, 30_000), box: { dimensions: new Cartesian3(50_000, 50_000, 60_000), material } });
  viewer.entities.add({ name: "圆锥", position: Cartesian3.fromDegrees(113, 30, 40_000), cylinder: { length: 80_000, topRadius: 0, bottomRadius: 35_000, material } });
  viewer.entities.add({ name: "球", position: Cartesian3.fromDegrees(114, 30, 35_000), ellipsoid: { radii: new Cartesian3(35_000, 35_000, 35_000), material } });
  viewer.entities.add({ name: "走廊", corridor: { positions: Cartesian3.fromDegreesArray([111.8, 29, 113, 29.4, 114, 29]), width: 18_000, material } });
  viewer.entities.add({ name: "墙体", wall: { positions: Cartesian3.fromDegreesArrayHeights([111.8, 30.8, 40_000, 113, 31.1, 70_000, 114.2, 30.8, 40_000]), material } });
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(113, 27, 420_000), orientation: { heading: 0, pitch: -0.8, roll: 0 } });
  return { sliders: [{ id: "opacity", label: "透明度", min: 0.1, max: 1, step: 0.05, value: 0.8, onChange: (value: number): void => { material.color = new ConstantProperty(CYAN.withAlpha(value)); } }] };
}
