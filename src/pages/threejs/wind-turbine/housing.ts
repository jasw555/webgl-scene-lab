// 机舱和塔筒曲面改编自 screen-picture-demo，许可见 public/licenses/wind-turbine.txt。
import * as T from "three";
import { mesh, TAU, type Geometry, type Point } from "./geometry.ts";

export function createTower({ palette: { materials, bladeGlass, wireMaterial }, outline }: Geometry): T.Group {
  const tower = new T.Group();
  mesh(
    new T.CylinderGeometry(0.95, 1.02, 0.42, 96),
    materials.dark,
    tower,
    1.7,
    -1.52,
    0,
  );
  for (const y of [-1.4, -1.64]) {
    const r = mesh(new T.TorusGeometry(0.96, 0.06, 8, 80), materials.silver, tower, 1.7, y, 0);
    r.rotation.x = Math.PI / 2;
  }
  const towerShell = mesh(
    new T.CylinderGeometry(0.81, 1.08, 6.5, 64, 12, true),
    bladeGlass,
    tower,
    1.7,
    -5.0,
    0,
  );
  outline(
    towerShell,
    new T.LineBasicMaterial({ color: 0x789aaf, transparent: true, opacity: 0.1 }),
  );
  for (let i = 0; i < 6; i++) {
    const y = -2 - i;
    const o = mesh(
      new T.TorusGeometry(0.86 + i * 0.04, 0.016, 5, 64),
      wireMaterial,
      tower,
      1.7,
      y,
      0,
    );
    o.rotation.x = Math.PI / 2;
  }
  return tower;
}

/** 用圆角截面放样出机舱，按纵向和环向生成连续网格。 */
export function createCasing({ palette: { glass, outlineMat, wireMaterial, materials }, link, outline }: Geometry): T.Group {
  const casing = new T.Group();
  const shellPositions: number[] = [],
    shellUvs: number[] = [],
    shellIndices: number[] = [];
  const sections = 44,
    sides = 80;
  function shellPoint(t: number, a: number): Point {
    const x = -2.6 + t * 9.05;
    const nose = 0.72 + 0.28 * Math.sin((Math.min(t / 0.16, 1) * Math.PI) / 2),
      tail = 1 - 0.16 * Math.pow(t, 5);
    const h = 1.46 * nose * tail,
      w = 1.3 * nose * tail;
    const sn = Math.sin(a),
      cs = Math.cos(a);
    return [
      x,
      0.15 + Math.sign(cs) * Math.pow(Math.abs(cs), 0.54) * h,
      Math.sign(sn) * Math.pow(Math.abs(sn), 0.54) * w,
    ];
  }
  for (let i = 0; i <= sections; i++)
    for (let j = 0; j <= sides; j++) {
      const t = i / sections,
        a = (j / sides) * TAU;
      shellPositions.push(...shellPoint(t, a));
      shellUvs.push(t, j / sides);
      if (i < sections && j < sides) {
        const n = i * (sides + 1) + j;
        shellIndices.push(n, n + sides + 1, n + 1, n + 1, n + sides + 1, n + sides + 2);
      }
    }
  const shellGeo = new T.BufferGeometry();
  shellGeo.setAttribute("position", new T.Float32BufferAttribute(shellPositions, 3));
  shellGeo.setAttribute("uv", new T.Float32BufferAttribute(shellUvs, 2));
  shellGeo.setIndex(shellIndices);
  shellGeo.computeVertexNormals();
  const shell = mesh(shellGeo, glass, casing, 0, 0, 0);
  shell.renderOrder = 4;
  for (const t of [0, 0.15, 0.4, 0.68, 1]) {
    const points = [];
    for (let j = 0; j <= 80; j++) points.push(new T.Vector3(...shellPoint(t, (j / 80) * TAU)));
    const l = new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      t === 0 || t === 1 ? outlineMat : wireMaterial,
    );
    casing.add(l);
  }
  for (const a of [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.22, Math.PI * 1.78]) {
    const pts = [];
    for (let i = 0; i <= 44; i++) pts.push(new T.Vector3(...shellPoint(i / 44, a)));
    casing.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), wireMaterial));
  }
  const hoodGeo = new T.PlaneGeometry(2.9, 2.68, 16, 18);
  const hp = hoodGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i),
      y = hp.getY(i);
    hp.setXYZ(i, x + 4.4, 2.0 + Math.sin((x / 2.9 + 0.5) * Math.PI) * 0.5, y);
  }
  hoodGeo.computeVertexNormals();
  const hood = mesh(hoodGeo, glass, casing, 0, 0, 0);
  hood.renderOrder = 5;
  outline(hood);
  for (const z of [-1.3, 1.3])
    link([5.9, 1.25, z], [5.9, 2.15, z], 0.026, materials.silver, casing);
  return casing;
}
