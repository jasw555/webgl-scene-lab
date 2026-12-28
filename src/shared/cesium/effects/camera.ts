import { Cartesian3, HeadingPitchRange, Matrix4, Math as CesiumMath, type Viewer } from "cesium";

export function focus(viewer: Viewer, heading: number, target: Cartesian3, range: number, pitch: number = -0.65): void {
  if (viewer.isDestroyed()) return;
  viewer.camera.lookAt(target, new HeadingPitchRange(heading, pitch, range));
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);
  viewer.scene.requestRender();
}

export function globeView(viewer: Viewer): void {
  if (viewer.isDestroyed()) return;
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(114, 26, 18_000_000), orientation: { heading: 0, pitch: -CesiumMath.PI_OVER_TWO, roll: 0 } });
  viewer.scene.requestRender();
}

/** lookAt 建立局部参考系后立即解除锁定，保留视角而允许用户继续自由旋转。 */
export function focusArea(viewer: Viewer): void {
  viewer.camera.lookAt(Cartesian3.fromDegrees(114.2, 30.55, 12_000), new HeadingPitchRange(0.3, -0.65, 190_000));
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);
  viewer.scene.requestRender();
}
