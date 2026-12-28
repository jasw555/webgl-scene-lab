import { Vector3, type Camera, type Object3D } from "three";

export interface ScreenPoint { x: number; y: number; visible: boolean }

/** 以画布的 CSS 像素坐标表示模型锚点，供热点、引线和浮窗共用。 */
export function createAnchorProjector(): (node: Object3D, camera: Camera, width: number, height: number) => ScreenPoint {
  const ndc = new Vector3();
  return (node: Object3D, camera: Camera, width: number, height: number): ScreenPoint => {
    node.getWorldPosition(ndc).project(camera);
    return {
      x: (ndc.x + 1) * width * 0.5,
      y: (1 - ndc.y) * height * 0.5,
      visible: Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) <= 1,
    };
  };
}
