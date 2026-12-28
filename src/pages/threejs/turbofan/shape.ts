/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { V, mesh } from "../../../shared/threejs/effects/fabric.ts";

type Sample = (u: number, v: number, i: number, j: number) => T.Vector3Tuple;

// 保持旋转面和叶型的采样顺序，让首尾接缝的法线可独立调整。
export function shape(cols: number, rows: number, sample: Sample): T.BufferGeometry {
  const points: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const a = j * (cols + 1) + i,
        b = a + cols + 1;
      points.push(...sample(i / cols, j / rows, i, j));
      uv.push(i / cols, j / rows);
      if (i < cols && j < rows)
        idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}


export function spine(path: T.Vector3Tuple[], steps: number, sides: number, radius: number): T.TubeGeometry {
  return new T.TubeGeometry(new T.CatmullRomCurve3(path.map(V)), steps, radius, sides);
}

export function rail(root: T.Object3D, path: T.Vector3Tuple[], radius: number, material: T.Material, steps: number): void {
  const curve = new T.CatmullRomCurve3(path.map(V), false, "catmullrom", .03);
  mesh(root, new T.TubeGeometry(curve, steps, radius, 8), material, 0, 0, 0, false);
}

export function samples<T>(count: number, sample: (t: number) => T): T[] {
  return Array.from({ length: count + 1 }, (_: unknown, i: number): T => sample(i / count));
}
