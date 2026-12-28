// 传动链尺寸和拆解方向改编自 screen-picture-demo，许可见 public/licenses/wind-turbine.txt。
import * as T from "three";
import type { ExplodedViewPart } from "../../../shared/threejs/effects/explodedView.ts";
import { mesh, TAU, type Geometry, type Point } from "./geometry.ts";

interface Drivetrain {
  groups: Record<"bedplate" | "shaft" | "gearbox" | "coupling" | "generator" | "converter", T.Group>;
  gearRotor: T.Group;
}

export function createDrivetrain(tools: Geometry, offsets: ExplodedViewPart[]): Drivetrain {
  const { box, cyl, ring, link, outline, bolts, palette: { materials } } = tools;
  function groupPart(offset: Point): T.Group {
    const object = new T.Group();
    offsets.push({ object, offset: new T.Vector3(...offset) });
    return object;
  }

  const bed = groupPart([0, -1.1, 0]);
  box(1.7, -1.15, 0, 8.5, 0.27, 2.22, materials.dark, bed);
  for (const z of [-0.94, 0.94]) {
    box(1.55, -0.92, z, 8.3, 0.22, 0.17, materials.alloy, bed);
    for (let x = -2; x < 6; x += 0.72)
      box(x, -0.73, z, 0.16, 0.25, 0.26, materials.silver, bed);
  }

  const shaft = groupPart([-1.2, 0, 0]);
  cyl(-1.9, 0, 0, 0.43, 2.6, materials.alloy, shaft);
  for (const x of [-2.6, -1.85, -0.87]) {
    cyl(x, 0, 0, 0.75, 0.27, materials.silver, shaft);
    ring(x - 0.14, 0, 0, 0.64, 0.07, materials.bronze, shaft);
    bolts(x - 0.16, 0.62, 16, shaft);
    box(x, -0.68, 0, 0.42, 0.62, 1.45, materials.dark, shaft);
  }

  const gear = groupPart([0, 0, 1.2]);
  cyl(0.25, 0, 0, 1.06, 1.7, materials.alloy, gear);
  cyl(-0.65, 0, 0, 1.16, 0.17, materials.silver, gear);
  cyl(1.13, 0, 0, 0.9, 0.15, materials.dark, gear);
  bolts(-0.75, 0.98, 28, gear);
  for (let x = -0.48; x < 1.1; x += 0.12) ring(x, 0, 0, 1.065, 0.025, materials.dark, gear);
  const gearRotor = new T.Group();
  gear.add(gearRotor);
  cyl(-0.81, 0, 0, 0.45, 0.12, materials.bronze, gearRotor);
  for (let i = 0; i < 48; i++) {
    const a = (TAU * i) / 48;
    const t = box(
      -0.84,
      Math.cos(a) * 0.58,
      Math.sin(a) * 0.58,
      0.1,
      0.13,
      0.1,
      materials.silver,
      gearRotor,
    );
    t.rotation.x = -a;
  }
  for (let a = 0; a < TAU; a += TAU / 3) {
    const y = Math.cos(a) * 0.72,
      z = Math.sin(a) * 0.72;
    cyl(-0.88, y, z, 0.27, 0.15, materials.bronze, gearRotor);
    ring(-0.99, y, z, 0.2, 0.025, materials.silver, gearRotor);
  }
  for (const z of [-0.9, 0.9]) box(0.25, -0.86, z, 1.8, 0.46, 0.38, materials.dark, gear);
  const coupling = groupPart([0.8, 0, 0]);
  cyl(1.55, 0, 0, 0.3, 1.4, materials.dark, coupling);
  for (const x of [1.15, 1.4, 1.65, 1.9]) {
    cyl(x, 0, 0, 0.48, 0.12, materials.silver, coupling);
    ring(x, 0, 0, 0.47, 0.025, materials.teal, coupling);
  }

  const gen = groupPart([2.0, 0, 0]);
  cyl(3.45, 0, 0, 0.86, 2.85, materials.alloy, gen);
  cyl(2.02, 0, 0, 0.94, 0.18, materials.dark, gen);
  cyl(4.9, 0, 0, 0.89, 0.16, materials.silver, gen);
  bolts(2.13, 0.76, 22, gen);
  bolts(5, 0.73, 22, gen);
  for (let i = 0; i < 52; i++) {
    const a = (TAU * i) / 52;
    const o = box(
      3.5,
      Math.cos(a) * 0.88,
      Math.sin(a) * 0.88,
      2.5,
      0.075,
      0.055,
      i % 5 === 0 ? materials.dark : materials.alloy,
      gen,
    );
    o.rotation.x = a;
  }
  for (const x of [2.35, 4.65]) ring(x, 0, 0, 0.9, 0.07, materials.dark, gen);
  box(3.6, 0.98, -0.15, 1.4, 0.42, 1.0, materials.silver, gen);
  outline(box(3.6, 1.2, -0.15, 1.42, 0.06, 1.02, materials.ceramic, gen));
  for (const z of [-0.65, 0.65]) {
    box(3.4, -0.9, z, 2.1, 0.32, 0.31, materials.dark, gen);
    link([2.9, -1, z], [2.8, -0.55, z], 0.09, materials.alloy, gen);
  }
  // 后端铜绕组、散热槽和电控柜。
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24;
    ring(4.99, Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0.105, 0.026, materials.copper, gen);
  }
  const rear = groupPart([1.8, 0, -1.2]);
  box(5.5, 0.2, 0, 1.0, 1.7, 1.9, materials.alloy, rear);
  for (const z of [-0.97, 0.97]) {
    const face = box(5.5, 0.2, z, 1.02, 1.65, 0.03, materials.dark, rear);
    outline(face);
    for (let y = -0.37; y < 0.8; y += 0.13)
      box(5.52, y, z * 1.01, 0.68, 0.035, 0.024, materials.alloy, rear);
  }
  box(5.56, 1.13, 0, 1.2, 0.22, 2.0, materials.silver, rear);
  // 线束和支架与底架一起下移。
  function tube(points: Point[], radius: number, material: T.Material): void {
    const path = new T.CatmullRomCurve3(points.map((p: Point): T.Vector3 => new T.Vector3(...p)));
    mesh(new T.TubeGeometry(path, 40, radius, 7), material, bed);
  }

  for (const z of [-1.05, 1.05]) {
    tube(
      [
        [-1.2, -0.55, z],
        [-0.8, -0.9, z],
        [2, -0.9, z],
        [3.8, -0.6, z],
        [5.2, -0.55, z],
      ],
      0.045,
      materials.teal,
    );
    tube(
      [
        [-1, -0.65, z],
        [0, -0.65, z],
        [1.3, -0.8, z],
        [5, -0.8, z],
      ],
      0.035,
      materials.black,
    );
  }
  for (const x of [-1.3, 0.2, 1.7, 3.2, 4.7])
    for (const z of [-1.15, 1.15]) {
      link([x, -1, z], [x, 1.2, z], 0.026, materials.dark, bed);
      link([x, -1, z], [x + 0.65, 1.2, z], 0.015, materials.alloy, bed);
    }
  return { groups: { bedplate: bed, shaft, gearbox: gear, coupling, generator: gen, converter: rear }, gearRotor };
}
