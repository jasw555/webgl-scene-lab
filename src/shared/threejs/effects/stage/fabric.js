/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh, metal, V } from '../fabric.ts';
import { tau } from '../math.ts';
export * from '../fabric.ts';
export function plate(parent, map, w, h, x, y, z, yaw = 0, pitch = 0, flat = false) {
  const mat = flat ? new T.MeshBasicMaterial() : metal(0xffffff, 0.08, 0.68);
  Object.assign(mat, {
    map,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const o = mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z, false);
  o.rotation.set(pitch, yaw, 0, 'YXZ');
  return o;
}
export function rail(parent, pts, r, mat, count = 0, closed = false, smooth = false, sides = 8) {
  const curve = new T.CatmullRomCurve3(pts.map(V), closed, 'catmullrom', smooth ? 0.5 : 0.03);
  const g = new T.TubeGeometry(curve, count || Math.max(12, pts.length * 4), r, sides, closed);
  const obj = mesh(parent, g, mat, 0, 0, 0, false);
  obj.userData.curve = curve;
  return obj;
}
export function trace(parent, pts, color, opacity = 0.8, loop = false) {
  const geom = new T.BufferGeometry().setFromPoints(pts.map(V));
  const obj = new (loop ? T.LineLoop : T.Line)(
    geom,
    new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
  parent.add(obj);
  return obj;
}
export function contour(rows, close = true) {
  const cols = rows[0].length;
  const pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < cols; j++) {
      pos.push(...rows[i][j]);
      uv.push(j / (cols - 1), i / (rows.length - 1));
      if (i > 0 && (j > 0 || close)) {
        const b = i * cols + j,
          a = j === 0 ? b + cols - 1 : b - 1;
        idx.push(a - cols, b - cols, b, b, a, a - cols);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
export function lathe(profile, sides = 40) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    sides,
    0,
    tau,
  );
}
