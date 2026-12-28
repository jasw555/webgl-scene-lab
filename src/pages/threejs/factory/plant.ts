/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { Fabric, mesh as attach, mount } from "../../../shared/threejs/effects/fabric.ts";
import { seed, tau } from "../../../shared/threejs/effects/math.ts";
import type { Surfaces } from "./surfaces.ts";

const zones = [
  "cooling", "boiler1", "boiler2", "generator", "extraction", "bays", "stacks", "auxiliary",
  "pipes", "conveyor", "workshop", "admin", "warehouses", "tanks", "fans", "loading",
] as const;
export type Zone = typeof zones[number];
type Area = Zone | "site";
type Batch = ReturnType<Fabric["batch"]>;

export interface Plant {
  groups: Map<Area, T.Group>;
  fans: T.Group[];
  panels: ReadonlySet<T.Material>;
}

function beveledBox(): T.ExtrudeGeometry {
  const b = 0.018,
    shape = new T.Shape();
  shape.moveTo(-0.5 + b, -0.5 + b);
  shape.lineTo(0.5 - b, -0.5 + b);
  shape.lineTo(0.5 - b, 0.5 - b);
  shape.lineTo(-0.5 + b, 0.5 - b);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 1 - 2 * b,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 1,
  });
  geo.translate(0, 0, -0.5 + b);
  return geo;
}

export function buildPlant(scene: T.Scene, { concreteMap, grassMap, paintMap }: Surfaces): Plant {
  const fabric = new Fabric(), edge = beveledBox(), rand = seed(20261020);
  const plant = mount(scene), fans: T.Group[] = [];
  const groups = new Map<Area, T.Group>();
  const batches = new Map<Area, Batch>();
  for (const area of [...zones, "site"] as const) {
    const group = mount(plant);
    group.name = area;
    groups.set(area, group);
    batches.set(area, fabric.batch(group));
  }
  const batch = (area: Area): Batch => batches.get(area)!;
  const mat = (color: string, roughness: number, metalness: number,
    extra: T.MeshStandardMaterialParameters = {}): T.MeshStandardMaterial =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const m = {
    shell: mat('#c4d5df', 0.86, 0.08, { map: paintMap }),
    inside: mat('#5b7b8e', 0.95, 0.02, { side: T.BackSide, map: concreteMap }),
    metal: mat('#b5c8d4', 0.72, 0.23, { map: paintMap }),
    roof: mat('#9fb8c5', 0.88, 0.12),
    white: mat('#a6bec9', 0.86, 0.08),
    trim: mat('#8faab9', 0.52, 0.32),
    steel: mat('#486d80', 0.7, 0.38),
    band: mat('#243f54', 0.8, 0.16),
    glass: mat('#385e73', 0.28, 0.54),
    window: mat('#294d60', 0.36, 0.3),
    vent: mat('#547382', 0.88, 0.2),
    pipe: mat('#7e9aaa', 0.55, 0.35),
    asphalt: mat('#52656b', 0.96, 0),
    curb: mat('#a4b7b8', 0.91, 0),
    grass: mat('#71866e', 1, 0, { map: grassMap }),
    leaf: mat('#45634e', 1, 0),
    leafLight: mat('#647b57', 1, 0),
    trunk: mat('#677266', 1, 0),
    base: mat('#547783', 0.86, 0.16),
    foundation: mat('#294756', 0.8, 0.23),
    lane: mat('#b8c5bf', 1, 0),
    light: new T.MeshBasicMaterial({ color: '#91d4e9' }),
    water: mat('#507682', 0.27, 0.45),
  };
  function box(x: number, y: number, z: number, w: number, h: number, d: number,
    material: T.Material = m.white, zone: Area = "site"): void {
    const beveled = material === m.metal || material === m.roof || (material === m.white && w >= 10 && h >= 3);
    if (beveled) batch(zone).custom(edge, x, y, z, w, h, d, material, 0, 0, 0);
    else batch(zone).box(x, y, z, w, h, d, material);
  }
  function cylinder(x: number, y: number, z: number, r: number, h: number, material: T.Material,
    zone: Area = "site"): void {
    batch(zone).disc(x, y, z, r, h, material, 16);
  }
  function beam(a: T.Vector3Tuple, b: T.Vector3Tuple, r: number, material: T.Material, zone: Area = "site"): void {
    batch(zone).pipe(a, b, r, material, 12);
  }
  function mesh(geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number,
    zone: Area, parent: T.Group = groups.get(zone)!): T.Mesh {
    return attach(parent, geo, material, x, y, z);
  }
  function pipe(points: T.Vector3Tuple[], r: number, zone: Area = "pipes"): T.Mesh {
    return mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map((v: T.Vector3Tuple): T.Vector3 => new T.Vector3(...v)),
          false,
          'centripetal',
        ),
        Math.max(16, points.length * 10),
        r,
        10,
        false,
      ),
      m.pipe,
      0,
      0,
      0,
      zone,
    );
  }
  function torus(x: number, y: number, z: number, r: number, tube: number,
    material: T.Material, zone: Area = "site"): void {
    batch(zone).hoop(x, y, z, r, tube, material, Math.PI / 2, 0, 0, r > 10 ? 96 : 32);
  }

  // 厂区基座、双层悬浮托板与地面车道。
  box(0, -1.1, 0, 190, 2.2, 96, m.base);
  box(0, -2.38, 0, 190.4, 0.36, 96.4, m.foundation);
  box(0, 0.04, 0, 188.8, 0.12, 94.8, m.grass);
  const plinthMaterial = new T.MeshBasicMaterial({
    color: '#367c9d',
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  });
  box(0, -7, 0, 202, 0.22, 106, plinthMaterial);
  box(
    0,
    -18,
    0,
    213,
    0.14,
    112,
    new T.MeshBasicMaterial({
      color: '#2d6482',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  );
  function road(x: number, z: number, w: number, d: number): void {
    box(x, 0.16, z, w + 0.5, 0.14, d + 0.5, m.curb);
    box(x, 0.25, z, w, 0.09, d, m.asphalt);
    if (w > d)
      for (let xx = x - w / 2 + 1.5; xx < x + w / 2; xx += 5)
        box(xx, 0.31, z, 2, 0.015, 0.09, m.lane);
    else
      for (let zz = z - d / 2 + 1.5; zz < z + d / 2; zz += 5)
        box(x, 0.31, zz, 0.09, 0.015, 2, m.lane);
  }
  road(0, 42, 183, 5.1);
  road(0, -42, 183, 4.5);
  road(-89, 0, 4.2, 84);
  road(89, 0, 4.2, 84);
  road(-13, 0, 5, 80);
  road(14, 0, 4.5, 80);
  road(42, 29, 93, 4);
  road(-51, 28, 67, 4);
  road(-77, -14, 4, 48);
  road(-53, -30, 69, 3.6);
  road(69, -14, 4.6, 49);
  for (let x = -88; x <= 88; x += 4.5) {
    box(x, 0.32, 45.5, 2.7, 0.06, 0.2, m.curb);
    box(x, 0.32, -45.5, 2.7, 0.06, 0.2, m.curb);
  }

  // 双曲线冷却塔的外壁、内衬、进风道、百叶和斜撑。
  const cx = -48,
    cz = 10;
  const radius = (y: number): number => 12.7 + 0.0078 * (y - 52) ** 2;
  const towerProfile: T.Vector2[] = [];
  for (let y = 9; y <= 69; y += 0.5)
    towerProfile.push(new T.Vector2(radius(y), 9 + (y - 9) * 0.937));
  const tower = mesh(new T.LatheGeometry(towerProfile, 160), m.shell, cx, 0, cz, 'cooling');
  tower.name = 'CT-01 · 双曲线混凝土塔壳';
  const innerProfile: T.Vector2[] = [];
  for (let y = 32; y <= 69; y += 0.5)
    innerProfile.push(new T.Vector2(radius(y) - 0.55, 9 + (y - 9) * 0.937));
  mesh(new T.LatheGeometry(innerProfile, 128), m.inside, cx, 0, cz, 'cooling');
  cylinder(cx, 32, cz, radius(32) - 0.65, 0.18, m.band, 'cooling');
  torus(cx, 65.22, cz, radius(69) - 0.12, 0.32, m.trim, 'cooling');
  torus(cx, 9, cz, radius(9), 0.34, m.trim, 'cooling');
  for (const start of [54, 59]) {
    const p: T.Vector2[] = [];
    for (let y = start; y <= start + 1.8; y += 0.15)
      p.push(new T.Vector2(radius(y) + 0.045, 9 + (y - 9) * 0.937));
    mesh(new T.LatheGeometry(p, 160), m.band, cx, 0, cz, 'cooling');
  }
  cylinder(cx, 0.7, cz, 26.4, 1.2, m.white, 'cooling');
  cylinder(cx, 4.6, cz, 25.5, 7.5, m.band, 'cooling');
  for (let y = 1.7; y < 8.8; y += 0.62) torus(cx, y, cz, 25.6, 0.105, m.vent, 'cooling');
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * tau,
      b = ((i + 1) / 72) * tau,
      r = 25.8;
    beam(
      [cx + Math.cos(a) * r, 1.3, cz + Math.sin(a) * r],
      [cx + Math.cos(a) * r, 9, cz + Math.sin(a) * r],
      0.13,
      m.trim,
      'cooling',
    );
    beam(
      [cx + Math.cos(a) * r, 1.4, cz + Math.sin(a) * r],
      [cx + Math.cos(b) * r, 8.8, cz + Math.sin(b) * r],
      0.075,
      m.trim,
      'cooling',
    );
  }
  torus(cx, 1.25, cz, 26.1, 0.24, m.trim, 'cooling');
  // 塔底水渠和循环泵。
  box(-48, 0.65, 26.5, 37, 0.25, 2.1, m.water, 'cooling');
  for (let i = 0; i < 6; i++) {
    box(-32 + i * 2.4, 1, -14, 1.65, 1.5, 3, m.vent, 'cooling');
    cylinder(-32 + i * 2.4, 2, -14, 0.55, 1, m.pipe, 'cooling');
  }

  // 屋顶、钢柱、进风格栅、幕墙与天窗使用同一个建筑分组。
  function building(x: number, z: number, w: number, d: number, h: number,
    zone: Zone, type: "office" | "industrial" = "industrial"): void {
    box(x, 0.45, z, w + 1, 0.6, d + 1, m.curb, zone);
    box(x, h / 2 + 0.6, z, w, h, d, type === 'office' ? m.white : m.metal, zone);
    box(x, h + 0.7, z, w + 0.6, 0.55, d + 0.6, m.roof, zone);
    box(x, 1.5, z, w + 0.16, 1.3, d + 0.16, m.steel, zone);
    for (const side of [-1, 1]) {
      box(
        x,
        Math.max(2.5, h * 0.76),
        z + side * (d / 2 + 0.06),
        w,
        0.72,
        0.14,
        type === 'office' ? m.glass : m.vent,
        zone,
      );
      box(
        x + side * (w / 2 + 0.06),
        Math.max(2.5, h * 0.76),
        z,
        0.14,
        0.72,
        d,
        type === 'office' ? m.glass : m.vent,
        zone,
      );
    }
    if (type === 'office') {
      for (let yy = 2.2; yy < h; yy += 2.6) {
        for (let xx = x - w / 2 + 1; xx < x + w / 2 - 0.5; xx += 2.1) {
          box(xx, yy, z + d / 2 + 0.06, 0.86, 1.0, 0.12, m.window, zone);
          box(xx, yy, z - d / 2 - 0.06, 0.86, 1.0, 0.12, m.window, zone);
        }
        for (let zz = z - d / 2 + 1; zz < z + d / 2 - 0.5; zz += 2.1) {
          box(x + w / 2 + 0.06, yy, zz, 0.12, 1.0, 0.86, m.window, zone);
          box(x - w / 2 - 0.06, yy, zz, 0.12, 1.0, 0.86, m.window, zone);
        }
      }
    } else {
      for (let xx = x - w / 2; xx <= x + w / 2; xx += 2.6) {
        box(xx, h / 2 + 0.6, z + d / 2 + 0.13, 0.12, h, 0.18, m.trim, zone);
        box(xx, h / 2 + 0.6, z - d / 2 - 0.13, 0.12, h, 0.18, m.trim, zone);
      }
      for (let zz = z - d / 2; zz <= z + d / 2; zz += 2.6) {
        box(x + w / 2 + 0.13, h / 2 + 0.6, zz, 0.18, h, 0.12, m.trim, zone);
        box(x - w / 2 - 0.13, h / 2 + 0.6, zz, 0.18, h, 0.12, m.trim, zone);
      }
      for (let xx = x - w / 2 + 3; xx < x + w / 2 - 1; xx += 4.2)
        box(xx, h + 1.4, z, 2.1, 1.1, d * 0.7, m.white, zone);
    }
  }
  building(36, -15, 22, 25, 30, "boiler1");
  building(57, -24, 22, 25, 38, "boiler2");
  building(46, 10, 51, 18, 17, "generator");
  building(67, 11, 10, 35, 24, "extraction");
  building(44, 23, 50, 9, 10, "bays");
  building(77, -22, 12, 27, 13, "extraction");
  building(20, 0, 12, 14, 16, "generator");
  box(17, 7.5, 7.1, 13, 12, 0.18, m.glass, 'generator');
  for (let i = 0; i < 5; i++) box(11 + i * 3.1, 7.5, 7.28, 0.24, 12, 0.3, m.trim, 'generator');
  box(17, 7.5, 7.28, 13, 0.24, 0.3, m.trim, 'generator');
  cylinder(27, 16, -2, 1.1, 30, m.pipe, 'boiler1');
  cylinder(29, 8, 3, 2.2, 14, m.pipe, 'boiler1');
  cylinder(69, 20, -27, 0.8, 38, m.trim, 'boiler2');
  for (let y = 5; y < 24; y += 3) {
    box(73, y, 13, 3, 0.2, 5, m.steel, 'extraction');
    for (const z of [10.5, 15.5])
      beam([71.5, y + 1, z], [74.5, y + 1, z], 0.06, m.trim, 'extraction');
  }
  for (let y = 1; y < 23; y += 0.6)
    beam([74.5, y, 11], [74.5, y, 13], 0.045, m.trim, 'extraction');
  for (const z of [11, 13]) beam([74.5, 0.8, z], [74.5, 24, z], 0.07, m.trim, 'extraction');
  for (let i = 0; i < 7; i++) {
    box(38 + i * 6, 4.5, 28, 4, 7, 1, m.vent, 'bays');
    box(38 + i * 6, 5.5, 28.6, 3.2, 0.2, 0.25, m.trim, 'bays');
  }

  // 排气筒的检修平台、护栏与爬梯。
  function stack(x: number, z: number, r: number, h: number): void {
    cylinder(x, h / 2 + 0.5, z, r, h, m.white, 'stacks');
    mesh(new T.CylinderGeometry(r * 0.78, r, 3, 32), m.roof, x, h + 2, z, 'stacks');
    cylinder(x, h + 3.7, z, r * 0.54, 1, m.trim, 'stacks');
    for (let y = 5; y < h; y += 6) {
      torus(x, y, z, r + 0.06, 0.08, m.steel, 'stacks');
    }
    torus(x, h - 1, z, r + 1, 0.16, m.trim, 'stacks');
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * tau;
      beam(
        [x + Math.cos(a) * (r + 0.8), h - 1, z + Math.sin(a) * (r + 0.8)],
        [x + Math.cos(a) * (r + 0.8), h + 0.3, z + Math.sin(a) * (r + 0.8)],
        0.045,
        m.trim,
        'stacks',
      );
    }
    torus(x, h + 0.3, z, r + 0.8, 0.055, m.trim, 'stacks');
    for (let y = 1; y < h; y += 0.7)
      beam([x + r + 0.2, y, z - 0.5], [x + r + 0.2, y, z + 0.5], 0.04, m.trim, 'stacks');
    for (const dz of [-0.5, 0.5])
      beam([x + r + 0.2, 1, z + dz], [x + r + 0.2, h + 1, z + dz], 0.06, m.trim, 'stacks');
  }
  stack(3, -17, 3.1, 27);
  stack(-7, 2, 2.5, 18);
  building(-1, -30, 11, 9, 6, 'auxiliary', 'office');
  // 将辅助用房放在机组北侧，避免西侧三台风机被墙体包住。
  building(-5, 10, 13, 7, 5, 'auxiliary', 'office');
  building(6, -3, 12, 9, 7, 'auxiliary', 'office');
  for (let i = 0; i < 4; i++) cylinder(-12 + i * 4, 8, -33, 1.65, 14, m.white, 'auxiliary');

  // 上下两层工艺管线与支架。
  for (let i = 0; i < 4; i++)
    pipe(
      [
        [-22, 9 + i * 0.75, 1 + i * 0.7],
        [-15, 9 + i * 0.75, 1 + i * 0.7],
        [-10, 9 + i * 0.75, -3],
        [5, 9 + i * 0.75, -3],
        [18, 9 + i * 0.75, -3],
        [22, 9 + i * 0.75, -10],
      ],
      0.4,
    );
  pipe(
    [
      [-22, 12, -6],
      [-15, 12, -6],
      [-12, 12, -9],
      [2, 12, -9],
      [7, 12, -4],
      [22, 12, -4],
    ],
    1.25,
  );
  for (let i = 0; i < 5; i++)
    pipe(
      [
        [-32, 5.7 + i * 0.42, 24 + i * 0.55],
        [0, 5.7 + i * 0.42, 24 + i * 0.55],
        [25, 5.7 + i * 0.42, 24 + i * 0.55],
        [63, 5.7 + i * 0.42, 24 + i * 0.55],
      ],
      0.23,
      'pipes',
    );
  for (let x = -31; x <= 63; x += 7) {
    for (const z of [23.7, 27.8]) beam([x, 0.5, z], [x, 8.4, z], 0.12, m.steel, 'pipes');
    beam([x, 8.2, 23.7], [x, 8.2, 27.8], 0.14, m.steel, 'pipes');
    if (x < 60) {
      beam([x, 2, 23.7], [x + 7, 8, 23.7], 0.075, m.trim, 'pipes');
    }
  }

  // 倾斜输送廊，沿梁轴定位箱体。
  const ca = new T.Vector3(58, 22, -2),
    cb = new T.Vector3(91, 4, 17),
    cd = cb.clone().sub(ca),
    cq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), cd.clone().normalize());
  const midpoint = ca.clone().lerp(cb, .5);
  const angles = new T.Euler().setFromQuaternion(cq, "YXZ");
  batch("conveyor").box(midpoint.x, midpoint.y, midpoint.z, 3.8, cd.length(), 3.2, m.roof,
    angles.x, angles.y, angles.z);
  for (let i = 0; i <= 8; i++) {
    const p = ca.clone().lerp(cb, i / 8);
    beam([p.x, p.y - 1.5, p.z], [p.x, 0.7, p.z], 0.16, m.steel, 'conveyor');
    if (i < 8) {
      const n = ca.clone().lerp(cb, (i + 1) / 8);
      beam([p.x, 0.8, p.z], [n.x, n.y - 1.6, n.z], 0.1, m.trim, 'conveyor');
    }
  }
  for (const dx of [-1.6, 1.6])
    beam([ca.x + dx, ca.y - 1.6, ca.z], [cb.x + dx, cb.y - 1.6, cb.z], 0.13, m.trim, 'conveyor');

  // 西侧配套房、前场仓库和办公楼。
  building(-78, -27, 19, 7, 4, 'workshop', 'office');
  building(-78, -11, 17, 7, 4, 'workshop', 'office');
  building(-80, 8, 14, 7, 4, 'workshop', 'office');
  building(-74, 34, 17, 6, 4, 'workshop', 'office');
  building(-23, 37, 17, 5, 4, 'auxiliary', 'office');
  building(-26, -33, 14, 7, 4, 'auxiliary', 'office');
  building(3, 35, 16, 7, 4, 'warehouses', 'office');
  building(27, 37, 13, 9, 5, 'warehouses');
  building(44, 36, 11, 10, 6, 'warehouses');
  building(63, 34, 13, 15, 13, 'admin', 'office');
  building(82, 35, 9, 13, 5, 'admin', 'office');
  box(63, 7.4, 41.57, 11, 10, 0.16, m.glass, 'admin');
  for (let x = 58; x < 69; x += 1.35) box(x, 7.4, 41.75, 0.13, 10, 0.22, m.trim, 'admin');
  for (let y = 3; y < 13; y += 2.6) box(63, y, 41.75, 11, 0.13, 0.22, m.trim, 'admin');

  const tank = (x: number, z: number, r: number, h: number): void => {
    cylinder(x, h / 2 + 0.5, z, r, h, m.white, 'tanks');
    const cap = mesh(
      new T.SphereGeometry(r, 24, 10, 0, tau, 0, Math.PI / 2),
      m.roof,
      x,
      h + 0.5,
      z,
      'tanks',
    );
    cap.scale.y = 0.2;
    for (const y of [2, h * 0.55, h]) torus(x, y, z, r + 0.03, 0.06, m.steel, 'tanks');
    beam([x + r + 0.15, 0.7, z], [x + r + 0.15, h + 0.9, z], 0.065, m.trim, 'tanks');
  };
  tank(18, 34, 3.4, 7);
  tank(23, 30, 3.4, 9);
  tank(17, 24, 2.3, 6);
  box(-1, 0.45, 18, 14, 0.2, 6, m.curb, 'fans');
  const bladeShape = new T.BoxGeometry(.42, .06, 1);
  const fanMaterial = mat('#456777', 0.62, 0.44);
  for (let i = 0; i < 4; i++) {
    const x = -5 + i * 3.4,
      z = 16.8;
    box(x, 2.1, z, 3, 3.1, 4, m.white, 'fans');
    cylinder(x, 3.8, z, 1.2, 0.28, m.vent, 'fans');
    torus(x, 4, z, 1.2, 0.11, m.trim, 'fans');
    const fan = mount(groups.get("fans")!, x, 4, z);
    for (let a = 0; a < 4; a++) {
      const blade = mesh(
        bladeShape,
        fanMaterial,
        0,
        0,
        0.4,
        'fans',
        fan,
      );
      blade.rotation.y = (a * Math.PI) / 2;
      blade.position.set(Math.sin((a * Math.PI) / 2) * 0.4, 0, Math.cos((a * Math.PI) / 2) * 0.4);
    }
    fans.push(fan);
  }

  // 屋顶设备、装卸区和道路车辆。
  const machines: [number, number, number, Zone][] = [
    [36, -15, 31.5, "boiler1"], [57, -24, 39.5, "boiler2"],
    [44, 10, 18.5, "generator"], [44, 23, 11.5, "bays"],
  ];
  for (const [x, z, h, zone] of machines) {
    for (let i = 0; i < 3; i++) {
      box(x - 6 + i * 5, h, z + 2, 3, 1.5, 2.5, m.white, zone);
      box(x - 6 + i * 5, h + 0.85, z + 2, 2.5, 0.1, 2, m.vent, zone);
    }
  }
  for (let i = 0; i < 12; i++) {
    box(73 + (i % 3) * 2.2, 0.9, -3 + Math.floor(i / 3) * 2, 1.5, 1.2, 1.4, m.steel, 'loading');
  }
  function truck(x: number, z: number): void {
    const y = 0.55;
    box(x, y + 1, z, 2.5, 1.8, 5, m.white, 'loading');
    box(x, y + 1, z + 3.4, 2.3, 1.7, 1.6, m.trim, 'loading');
    box(x, y + 1.4, z + 4.25, 1.8, 0.65, 0.05, m.glass, 'loading');
    for (const xx of [-1.25, 1.25])
      for (const zz of [-1.8, 1.8, 3.3]) {
        batch("loading").disc(x + xx, y - .05, z + zz, .45, .22, m.band, 10, 0, 0, Math.PI / 2);
      }
  }
  truck(-13, 29);
  truck(88, -32);
  for (let i = 0; i < 9; i++) {
    box(51 + i * 3.1, 0.34, 44.5, 2.2, 0.03, 3, m.curb);
    box(51 + i * 3.1, 0.45, 44.5, 1.4, 0.4, 2.4, i % 2 ? m.glass : m.white);
  }

  // 沿道路种植的乔木按树干和两种叶色合批。
  const foliage = new T.IcosahedronGeometry(1, 1);
  function tree(x: number, z: number, size: number): void {
    const h = (2.3 + rand() * 1.4) * size;
    cylinder(x, h * 0.4, z, 0.12 * size, h * 0.8, m.trunk);
    for (let j = 0; j < 3; j++) {
      const material = j === 1 ? m.leafLight : m.leaf;
      batch("site").custom(foliage,
        x + (rand() - .5) * 1.1 * size,
        h * .7 + j * .38 * size,
        z + (rand() - .5) * 1.1 * size,
        1.05 * size, 1.25 * size, 1.02 * size, material, 0, 0, 0);
    }
  }
  for (let x = -91; x < 93; x += 2.1) {
    tree(x, 46.5, 0.7 + rand() * 0.22);
    tree(x, -46.4, 0.65 + rand() * 0.3);
  }
  for (let z = -43; z < 43; z += 2.5) {
    tree(-93, z, 0.7);
    tree(93, z, 0.65);
  }
  for (let x = -85; x < -18; x += 2.4) tree(x, 23.8, 0.7);
  for (let x = -83; x < -22; x += 3.5) tree(x, -37, 0.65);
  for (let x = -8; x < 76; x += 2.8) if (x < 10 || x > 37) tree(x, 39.7, 0.62);
  for (let z = -33; z < 23; z += 3.4) {
    tree(-17, z, 0.7);
    if (z > 0) tree(10, z, 0.6);
  }
  box(76, 0.36, 34, 15, 0.16, 18, m.asphalt, 'loading');
  torus(75, 0.49, 34, 2.8, 0.16, m.curb);
  cylinder(75, 0.5, 34, 2.55, 0.12, m.grass);
  tree(75, 34, 0.8);
  for (const x of [-86, 10, 87])
    for (const z of [-39, 39]) {
      beam([x, 0.4, z], [x, 6.5, z], 0.07, m.steel);
      beam([x, 6.5, z], [x + 1, 6.5, z], 0.06, m.steel);
      box(x + 1, 6.5, z, 1, 0.15, 0.4, m.light);
    }
  for (let x = -87; x < 90; x += 5) {
    beam([x, 0.5, -47], [x, 2.2, -47], 0.045, m.steel);
    beam([x, 1.9, -47], [x + 5, 1.9, -47], 0.045, m.steel);
  }

  for (const group of batches.values()) {
    for (const item of group.flush()) {
      const material = item.material;
      if (Array.isArray(material)) continue;
      item.castShadow = !material.transparent && material !== m.leaf && material !== m.leafLight;
      item.receiveShadow = !material.transparent;
    }
  }
  return { groups, fans, panels: new Set([m.shell, m.metal, m.roof]) };
}
