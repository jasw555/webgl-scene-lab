import * as T from "three";
import { drop, pickup, route } from "./transport.ts";

export function createGuide(): T.Group {
  const guide = new T.Group();
  const color = 0x55f5ff;
  const material = new T.MeshBasicMaterial({ color, toneMapped: false, side: T.DoubleSide });
  const length = route.getLength();
  const count = Math.round(length / 0.71);
  const dashes = new T.InstancedMesh(new T.BoxGeometry(0.41, 0.009, 0.048), material, count);
  const matrix = new T.Matrix4();
  for (let i = 0; i < count; i++) {
    const at = i / count;
    const point = route.getPoint(at);
    const direction = route.getTangent(at);
    matrix.makeRotationY(-Math.atan2(direction.y, direction.x));
    matrix.setPosition(point.x, 0.124, point.y);
    dashes.setMatrixAt(i, matrix);
  }
  guide.add(dashes);
  const arrow = new T.Shape();
  arrow.moveTo(0.29, 0);
  arrow.lineTo(-0.12, -0.17);
  arrow.lineTo(-0.035, 0);
  arrow.lineTo(-0.12, 0.17);
  const arrows = new T.InstancedMesh(new T.ShapeGeometry(arrow).rotateX(-Math.PI / 2), material, 14);
  for (let i = 0; i < 14; i++) {
    const at = (i + 0.5) / 14;
    const p = route.getPoint(at);
    const dir = route.getTangent(at);
    matrix.makeRotationY(-Math.atan2(dir.y, dir.x));
    matrix.setPosition(p.x, 0.134, p.y);
    arrows.setMatrixAt(i, matrix);
  }
  guide.add(arrows);
  for (const station of [pickup, drop]) {
    const ring = new T.Mesh(new T.RingGeometry(0.86, 0.925, 56), material);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(station.x, 0.119, station.z);
    guide.add(ring);
  }
  return guide;
}
