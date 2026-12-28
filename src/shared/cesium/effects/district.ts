import { Cartesian3, Color, Matrix4, ShadowMode, Transforms, type Entity, type Viewer } from "cesium";

/** 阴影和天气均使用本地简单街区，不请求远程模型。 */
export function createDistrict(viewer: Viewer): { center: Cartesian3; entities: Entity[] } {
  const center = Cartesian3.fromDegrees(114.3, 30.59);
  const transform = Transforms.eastNorthUpToFixedFrame(center);
  const position = (x: number, y: number, z: number): Cartesian3 => Matrix4.multiplyByPoint(transform, new Cartesian3(x, y, z), new Cartesian3());
  const entities = [viewer.entities.add({ position: position(0, 0, -10), box: { dimensions: new Cartesian3(2300, 1900, 20), material: Color.fromCssColorString("#a1b6bd"), shadows: ShadowMode.RECEIVE_ONLY } })];
  for (let index = 0; index < 9; index += 1) {
    const height = 120 + (index % 4) * 105;
    entities.push(viewer.entities.add({ position: position(-640 + index % 3 * 580, -500 + Math.floor(index / 3) * 480, height / 2), box: {
      dimensions: new Cartesian3(190, 160, height), material: Color.fromCssColorString(index % 2 === 0 ? "#367c9c" : "#5ab0b7"), shadows: ShadowMode.ENABLED,
    } }));
  }
  return { center, entities };
}
