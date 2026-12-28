// 程序化几何改编自 screen-picture-demo，许可见 public/licenses/wind-turbine.txt。
import * as T from "three";
import { createMaterials } from "./materials.ts";

export const TAU = Math.PI * 2;
export type Point = [number, number, number];

export function mesh(geo: T.BufferGeometry, mat: T.Material, parent: T.Group, x = 0, y = 0, z = 0): T.Mesh {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

/** 仅在一台风机内共享几何体，卸载时随整机一起释放。 */
export class Geometry {
  readonly palette = createMaterials();
  private readonly cache = new Map<string, T.BufferGeometry>();

  shared = (key: string, create: () => T.BufferGeometry): T.BufferGeometry => {
    const saved = this.cache.get(key);
    if (saved) return saved;
    const geo = create();
    this.cache.set(key, geo);
    return geo;
  };

  box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, mat: T.Material, parent: T.Group): T.Mesh => {
    const o = mesh(this.shared("box", (): T.BoxGeometry => new T.BoxGeometry()), mat, parent, x, y, z);
    o.scale.set(sx, sy, sz);
    return o;
  };

  cyl = (x: number, y: number, z: number, r: number, len: number, mat: T.Material, parent: T.Group): void => {
    const o = mesh(this.shared("cylinder", (): T.CylinderGeometry => new T.CylinderGeometry(1, 1, 1, 56)), mat, parent, x, y, z);
    o.scale.set(r, len, r);
    o.rotation.z = Math.PI / 2;
  };

  ring = (x: number, y: number, z: number, r: number, tube: number, mat: T.Material, parent: T.Group): void => {
    const geo = this.shared(`torus:${r}:${tube}`, (): T.TorusGeometry => new T.TorusGeometry(r, tube, 8, 80));
    mesh(geo, mat, parent, x, y, z).rotation.y = Math.PI / 2;
  };

  link = (a: Point, b: Point, r: number, mat: T.Material, parent: T.Group): void => {
    const start = new T.Vector3(...a);
    const end = new T.Vector3(...b);
    const direction = end.clone().sub(start);
    const o = mesh(new T.CylinderGeometry(r, r, direction.length(), 10), mat, parent);
    o.position.copy(start.add(end).multiplyScalar(0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  };

  outline = (o: T.Mesh, mat: T.LineBasicMaterial = this.palette.outlineMat): void => {
    o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry, 25), mat));
  };

  bolts = (x: number, r: number, count: number, parent: T.Group): void => {
    const geo = this.shared("bolt", (): T.CylinderGeometry => new T.CylinderGeometry(0.045, 0.045, 0.07, 6));
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count;
      const b = mesh(geo, this.palette.materials.dark, parent, x, Math.cos(a) * r, Math.sin(a) * r);
      b.rotation.z = Math.PI / 2;
    }
  };
}

/** 同一部件内，螺栓、散热片等相同网格合为一次绘制，保留部件级拾取。 */
export function batchMeshes(root: T.Group): void {
  const groups: T.Group[] = [];
  root.traverse((o: T.Object3D): void => { if (o instanceof T.Group) groups.push(o); });
  for (const parent of groups) {
    const batches = new Map<string, T.Mesh[]>();
    for (const o of parent.children) {
      if (!(o instanceof T.Mesh) || o.children.length || !(o.material instanceof T.MeshStandardMaterial)) continue;
      const key = o.geometry.uuid + o.material.uuid;
      const batch = batches.get(key) ?? [];
      batch.push(o);
      batches.set(key, batch);
    }
    for (const objects of batches.values()) {
      if (objects.length < 3) continue;
      const first = objects[0];
      const batch = new T.InstancedMesh(first.geometry, first.material, objects.length);
      objects.forEach((o: T.Mesh, index: number): void => {
        o.updateMatrix();
        batch.setMatrixAt(index, o.matrix);
        parent.remove(o);
      });
      parent.add(batch);
    }
  }
}
