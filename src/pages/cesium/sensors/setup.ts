import {
  ArcType, Cartesian2, Cartesian3, Color, ConstantPositionProperty, ConstantProperty, Math as CesiumMath,
  Matrix4, Quaternion, Transforms, type Viewer,
} from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus } from "@/shared/cesium/effects/camera";

/**
 * 方位/俯仰先得到 ENU 方向，再转为 ECEF。Cesium 圆柱沿局部 Z 轴，
 * 因此把 +Z 指向射线反向，使 topRadius=0 的锥尖始终留在传感器顶点。
 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const origin = Cartesian3.fromDegrees(114.3, 30.59);
  const frame = Transforms.eastNorthUpToFixedFrame(origin);
  const apex = Matrix4.multiplyByPoint(frame, new Cartesian3(0, 0, 3500), new Cartesian3());
  let heading = 40;
  let pitch = -65;
  let range = 5500;
  let scanning = false;
  let disposed = false;
  let previous = performance.now();
  const originalDepth = viewer.scene.globe.depthTestAgainstTerrain;
  viewer.scene.globe.depthTestAgainstTerrain = true;
  const cone = viewer.entities.add({ cylinder: { length: range, topRadius: 0, bottomRadius: range * Math.tan(CesiumMath.toRadians(18)), material: Color.CYAN.withAlpha(0.18), outline: true, outlineColor: Color.CYAN.withAlpha(0.7), numberOfVerticalLines: 12 } });
  const axis = viewer.entities.add({ polyline: { positions: [apex, origin], width: 2, arcType: ArcType.NONE, material: Color.ORANGE } });
  const source = viewer.entities.add({ position: apex, point: { pixelSize: 12, color: Color.WHITE, outlineColor: Color.CYAN, outlineWidth: 2 }, label: { text: "传感器 · 离地 3500 m", font: "13px sans-serif", pixelOffset: new Cartesian2(0, -22) } });
  const update = (): void => {
    if (disposed || viewer.isDestroyed()) return;
    const h = CesiumMath.toRadians(heading); const p = CesiumMath.toRadians(pitch);
    const direction = Matrix4.multiplyByPointAsVector(frame, new Cartesian3(Math.sin(h) * Math.cos(p), Math.cos(h) * Math.cos(p), Math.sin(p)), new Cartesian3());
    const center = Cartesian3.add(apex, Cartesian3.multiplyByScalar(direction, range / 2, new Cartesian3()), new Cartesian3());
    const z = Cartesian3.negate(direction, new Cartesian3());
    const rotationAxis = Cartesian3.cross(Cartesian3.UNIT_Z, z, new Cartesian3());
    const angle = Math.acos(CesiumMath.clamp(z.z, -1, 1));
    if (Cartesian3.magnitudeSquared(rotationAxis) < 1e-12) Cartesian3.clone(Cartesian3.UNIT_X, rotationAxis);
    else Cartesian3.normalize(rotationAxis, rotationAxis);
    cone.position = new ConstantPositionProperty(center);
    cone.orientation = new ConstantProperty(Quaternion.fromAxisAngle(rotationAxis, angle));
    if (cone.cylinder) { cone.cylinder.length = new ConstantProperty(range); cone.cylinder.bottomRadius = new ConstantProperty(range * Math.tan(CesiumMath.toRadians(18))); }
    if (axis.polyline) axis.polyline.positions = new ConstantProperty([apex, Cartesian3.add(apex, Cartesian3.multiplyByScalar(direction, range, new Cartesian3()), new Cartesian3())]);
    viewer.scene.requestRender();
  };
  const status = (): void => report(`视场角 36° · 方位 ${heading.toFixed(0)}° · 俯仰 ${pitch}° · 量程 ${range} m。圆锥表示传感器的几何视场。`);
  const removeFrame = viewer.scene.preUpdate.addEventListener((): void => {
    if (disposed || viewer.isDestroyed()) return;
    const now = performance.now(); const delta = Math.min((now - previous) / 1000, 0.1); previous = now;
    if (scanning) { heading = (heading + delta * 12) % 360; update(); }
  });
  update(); status(); focus(viewer, .2, origin, 15_000, -0.62);
  return { actions: [
    { label: "开始 / 停止扫描", pressed: (): boolean => scanning, run: (): void => { scanning = !scanning; previous = performance.now(); report(scanning ? "传感器正在绕方位角扫描。" : "方位扫描已停止。"); } },
    { label: "重置视角", run: (): void => focus(viewer, .2, origin, 15_000, -0.62) },
  ], sliders: [
    { id: "sensor-heading", label: "方位角", min: 0, max: 360, step: 1, value: 40, unit: "°", onChange: (value: number): void => { heading = value; scanning = false; update(); status(); } },
    { id: "sensor-pitch", label: "俯仰角", min: -90, max: -15, step: 1, value: -65, unit: "°", onChange: (value: number): void => { pitch = value; update(); status(); } },
    { id: "sensor-range", label: "量程", min: 1000, max: 12_000, step: 250, value: 5500, unit: "m", onChange: (value: number): void => { range = value; update(); status(); } },
  ], dispose: (): void => {
    if (disposed) return; disposed = true; removeFrame();
    if (!viewer.isDestroyed()) viewer.scene.globe.depthTestAgainstTerrain = originalDepth;
    removeEntities(viewer, [cone, axis, source]);
  } };
}
