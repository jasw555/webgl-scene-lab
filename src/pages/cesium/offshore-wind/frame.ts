import { Cartesian3, Matrix4, Transforms } from "cesium";

// 示例海域的局部东、北、天坐标系。点位为场景布局，并非实测机位。
export const frame = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(122.45, 31.1));
export const inverse = Matrix4.inverseTransformation(frame, new Matrix4());

export function world(x: number, y: number, z: number): Cartesian3 {
  return Matrix4.multiplyByPoint(frame, new Cartesian3(x, y, z), new Cartesian3());
}

export function direction(x: number, y: number, z: number): Cartesian3 {
  return Matrix4.multiplyByPointAsVector(frame, new Cartesian3(x, y, z), new Cartesian3());
}
