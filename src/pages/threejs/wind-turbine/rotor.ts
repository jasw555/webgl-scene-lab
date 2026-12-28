// 轮毂、轴承与扭转叶型改编自 screen-picture-demo，许可见 public/licenses/wind-turbine.txt。
import * as T from "three";
import { mesh, TAU, type Geometry } from "./geometry.ts";

export interface RotorAssembly {
  rotor: T.Group;
  hub: T.Group;
  bearings: T.Group[];
  blades: T.Group[];
}

export function createRotor(tools: Geometry): RotorAssembly {
  const { box, cyl, ring, link, shared, palette: { materials, glass, bladeGlass } } = tools;
  const rotor = new T.Group();
  rotor.position.x = -3.15;
  const bearings: T.Group[] = [];
  const blades: T.Group[] = [];
  const rotorFrame = new T.Group();
  rotor.add(rotorFrame);
  const hubShell = mesh(
    new T.SphereGeometry(1.13, 48, 24, 0, TAU, 0, Math.PI),
    glass,
    rotorFrame,
    -0.28,
    0,
    0,
  );
  hubShell.scale.set(1.15, 1, 1);
  hubShell.renderOrder = 4;
  cyl(0, 0, 0, 0.56, 1.3, materials.silver, rotorFrame);
  cyl(-0.7, 0, 0, 0.42, 0.14, materials.dark, rotorFrame);
  ring(-1.05, 0, 0, 0.56, 0.035, materials.silver, rotorFrame);
  for (let a = 0; a < TAU; a += TAU / 3) {
    const arm = new T.Group();
    arm.rotation.x = a;
    rotor.add(arm);
    const bearing = new T.Group();
    bearings.push(bearing);
    arm.add(bearing);
    mesh(
      new T.CylinderGeometry(0.57, 0.57, 0.23, 64),
      materials.silver,
      bearing,
      -0.1,
      0.93,
      0,
    );
    for (const yy of [0.84, 1.04]) {
      const r = mesh(
        new T.TorusGeometry(0.54, 0.045, 8, 64),
        materials.bronze,
        bearing,
        -0.1,
        yy,
        0,
      );
      r.rotation.x = Math.PI / 2;
    }
    for (let j = 0; j < 18; j++) {
      const b = (TAU * j) / 18;
      mesh(
        shared("pitch-bolt", (): T.CylinderGeometry => new T.CylinderGeometry(0.028, 0.028, 0.07, 6)),
        materials.dark,
        bearing,
        -0.1 + Math.cos(b) * 0.47,
        1.08,
        Math.sin(b) * 0.47,
      );
    }
    const actuator = new T.Group();
    actuator.rotation.x = a;
    rotorFrame.add(actuator);
    link([-0.65, 0.05, 0.1], [-0.1, 0.95, 0.2], 0.06, materials.alloy, actuator);
    link([-0.7, 0.2, -0.08], [0.25, 0.87, -0.2], 0.045, materials.bronze, actuator);
    link([-0.6, 0.4, 0.3], [0.12, 0.92, 0.3], 0.034, materials.silver, actuator);
    box(-0.48, 0.45, 0.1, 0.38, 0.22, 0.32, materials.ceramic, actuator);
    const blade = new T.Group();
    blades.push(blade);
    arm.add(blade);
    const bp: number[] = [],
      bu: number[] = [],
      bi: number[] = [],
      nr = 50,
      nc = 22;
    for (let i = 0; i <= nr; i++) {
      const t = i / nr,
        r = 1.06 + t * 7.7;
      const chord =
        (1.0 + 1.95 * Math.sin(Math.pow(t, 0.55) * Math.PI)) * (1 - 0.93 * Math.pow(t, 2.5));
      const twist = 0.4 * (1 - t) - 0.1;
      for (let j = 0; j <= nc; j++) {
        const u = j / nc,
          theta = u * TAU;
        const zz = Math.cos(theta) * chord * 0.5;
        const thickness = (0.12 * (1 - t) + 0.015) * Math.sin(theta);
        const xx =
          -0.1 + Math.sin(theta) * chord * 0.11 + Math.sin(twist) * zz - 0.45 * Math.pow(t, 2);
        bp.push(xx, r, Math.cos(twist) * zz + thickness);
        bu.push(t, u);
        if (i < nr && j < nc) {
          const n = i * (nc + 1) + j;
          bi.push(n, n + 1, n + nc + 1, n + 1, n + nc + 2, n + nc + 1);
        }
      }
    }
    const bg = new T.BufferGeometry();
    bg.setAttribute("position", new T.Float32BufferAttribute(bp, 3));
    bg.setAttribute("uv", new T.Float32BufferAttribute(bu, 2));
    bg.setIndex(bi);
    bg.computeVertexNormals();
    const b = mesh(bg, bladeGlass, blade);
    b.renderOrder = 3;
    const contour = [];
    for (let i = 0; i <= nr; i++) {
      const v = i * (nc + 1) * 3;
      contour.push(new T.Vector3(bp[v], bp[v + 1], bp[v + 2]));
    }
    for (let i = nr; i >= 0; i--) {
      const v = (i * (nc + 1) + nc / 2) * 3;
      contour.push(new T.Vector3(bp[v], bp[v + 1], bp[v + 2]));
    }
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints(contour),
      new T.LineBasicMaterial({ color: 0xb3ccdb, transparent: true, opacity: 0.37 }),
    );
    blade.add(line);
  }
  rotor.rotation.x = -0.25;
  return { rotor, hub: rotorFrame, bearings, blades };
}
