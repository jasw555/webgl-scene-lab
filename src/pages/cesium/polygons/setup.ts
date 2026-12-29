import { Cartesian3, Color, ConstantProperty, PolygonHierarchy, Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

const CYAN = Color.fromCssColorString("#58dac9");
const ORANGE = Color.fromCssColorString("#ffad66");

/** 用同一观察角度比较平面、带孔与拉伸面；孔通过 PolygonHierarchy 层级表达，而不是覆盖一块透明面。 */
export function setup(viewer: Viewer): ExampleSession {
  viewer.entities.add({ name: "普通多边形", polygon: { hierarchy: Cartesian3.fromDegreesArray([109, 30, 110, 30, 110.3, 31, 109.5, 31.3]), material: CYAN.withAlpha(0.7), outline: true, outlineColor: Color.WHITE } });
  viewer.entities.add({ name: "带孔多边形", polygon: {
    hierarchy: new PolygonHierarchy(Cartesian3.fromDegreesArray([111, 30, 112.4, 30, 112.4, 31.3, 111, 31.3]), [new PolygonHierarchy(Cartesian3.fromDegreesArray([111.4, 30.4, 111.4, 30.9, 112, 30.9, 112, 30.4]))]),
    material: ORANGE.withAlpha(0.8), height: 0, outline: true,
  } });
  // extrudedHeight 是另一端面的椭球高程；这里从默认 0 m 底面拉伸，数值才等于实体高度。
  const extruded = viewer.entities.add({ name: "拉伸多边形", polygon: { hierarchy: Cartesian3.fromDegreesArray([113, 30, 114, 30, 114.5, 31, 113.5, 31.4]), extrudedHeight: 60_000, material: Color.SKYBLUE.withAlpha(0.8), outline: true } });
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(111.7, 28, 480_000), orientation: { heading: 0, pitch: -0.85, roll: 0 } });
  return { sliders: [{ id: "extrusion", label: "拉伸高度", min: 0, max: 150_000, step: 5000, value: 60_000, unit: "m", onChange: (value: number): void => { if (extruded.polygon) extruded.polygon.extrudedHeight = new ConstantProperty(value); } }] };
}
