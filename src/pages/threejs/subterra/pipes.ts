/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { createPipeFlow, type PipeFlow } from "../../../shared/threejs/effects/pipeFlow.ts";
import { mount, lit, metal } from "../../../shared/threejs/effects/fabric.ts";
import { branches, types, offsetOf, zOf, type Context, type Frame, type Metrics } from "./network.ts";
import { junctions, trunkPath, branchLayout, type Riser } from "./layout.ts";
import { tau } from "../../../shared/threejs/effects/math.ts";

const steel = 0x92afbd, gun = 0x2a4859;
interface Layer {
  parent: T.Group;
  parts: [PipeFlow, PipeFlow][];
  update(s: Frame, m: Metrics, dt: number, up: number, hover: number | null): void;
}
export interface Gallery {
  mains: Layer[];
  update(s: Frame, m: Metrics, up: number, hover: number | null): void;
}

function network(ctx: Context, k: number): Layer {
  const parent = mount(ctx.scene);
  const [, , color, y] = types[k];
  const b = ctx.fabric.batch(parent);
  const displacement = offsetOf(k);
  const wall = metal(0x3f6071, 0.66, 0.3);
  const rim = lit(color, 1.12);
  const z = zOf(k);
  const trunk = createPipeFlow(parent, [trunkPath(k)], { radius: .461, sides: 16, color, interval: 8 });
  const parts: [PipeFlow, PipeFlow][] = [];
  const shafts: Riser[] = [];
  const distance = [0, 0, 0, 0];
  let total = 0;
  for (let x = -30; x <= 30; x += 3) {
    b.disc(x, y, z, 0.506, 0.16, steel, 20, 0, 0, Math.PI / 2);
    b.disc(x, y, -16.39, 0.516, 0.23, gun, 20, 0, 0, Math.PI / 2);
    if (x % 6 === 0) {
      b.box(x, y - 0.582, z, 0.59, 0.23, 0.88, gun);
      b.box(x, y - 0.78, z, 0.84, 0.18, 1.07, steel);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = branches[i][0] + displacement;
    const layout = branchLayout(k, i);
    b.disc(x, y, z, 0.693, 0.588, wall, 20);
    b.disc(x, y + 0.376, z, 0.562, 0.27, rim, 20);
    b.disc(x, y + 0.513, z, 0.393, 0.057, 0x0d2431, 20);
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      b.disc(x + 0.492 * Math.cos(a), y + 0.525, z + 0.492 * Math.sin(a), 0.061, 0.034, steel, 8);
    }
    for (const zz of [-13, -7, 0.4, 11.64, 18.09]) {
      if (k === 2 && i === 3 && zz === 11.64) continue;
      if (Math.abs(zz - z) < 1) continue;
      b.disc(x, y, zz, 0.356, 0.19, 0x9caeb5, 16, Math.PI / 2);
    }
    for (const zz of junctions) b.ball(x, y, zz, .381, .384, .411, wall, 12);
    for (const shaft of layout.shafts) b.disc(shaft.x, y + .66, shaft.z, .201, .31, steel, 12);
    shafts.push(...layout.shafts);
    const main = createPipeFlow(parent, layout.main, { color, radius: .298, sides: 14, interval: 4.1 });
    const out = createPipeFlow(parent, layout.laterals, { color, radius: .147, sides: 11, interval: 2.36 });
    parts.push([main, out]);
  }
  // 后半街区优先排列，剖面开合时只变更可见立管的实例数。
  shafts.sort((a: Riser, b: Riser): number => a.side - b.side);
  const rear = shafts.filter((o: Riser): boolean => o.side < 0).length;
  const risers = new T.InstancedMesh(
    new T.CylinderGeometry(0.139, 0.139, 1, 10),
    rim,
    shafts.length,
  );
  const placement = new T.Matrix4();
  shafts.forEach(({ x, z }: Riser, i: number): void => { risers.setMatrixAt(i, placement.makeTranslation(x, 0, z)); });
  risers.computeBoundingSphere();
  parent.add(risers);
  b.flush();
  const colorScale = new T.Color();
  let lastZone = -2;

  function update(s: Frame, m: Metrics, dt: number, up: number, hover: number | null): void {
    // 累加位移，调节流量时不会重置或跳变已有波前。
    const step = dt * (2.4 + .0039 * m.gross[k]);
    total = s.t === 0 ? 0 : total + step;
    for (let i = 0; i < parts.length; i++) {
      distance[i] = s.t === 0 ? 0 : distance[i] + step * (.51 + m.ratios[i]);
    }
    parent.visible = s.view <= 1 || s.selected === k;
    if (!parent.visible) return;
    const h = up - .73 - y - .42;
    risers.scale.y = h;
    risers.position.y = y + .4 + h * .5;
    risers.count = s.view === 1 ? shafts.length : rear;
    const trace = s.view === 2;
    const zone = trace ? s.zone : -1;
    if (zone !== lastZone) {
      shafts.forEach((shaft: Riser, i: number): void => {
        const light = !trace ? 1 : shaft.zone === zone ? 1.7 : .08;
        risers.setColorAt(i, colorScale.setScalar(light));
      });
      if (risers.instanceColor) risers.instanceColor.needsUpdate = true;
      lastZone = zone;
    }
    trunk.seek(total, trace ? .54 : k === s.selected ? 1.16 : .69, s.flow);
    for (let i = 0; i < parts.length; i++) {
      const active = zone === i || hover === k * branches.length + i;
      const gain = active ? 1.85 : trace ? .085 : k === s.selected ? .96 : .57;
      for (const part of parts[i]) part.seek(distance[i], gain, s.flow, active);
    }
  }
  return { parent, parts, update };
}

export function pipeGallery(ctx: Context): Gallery {
  const mains = types.map((_: unknown, k: number): Layer => network(ctx, k));
  const bench = mount(ctx.scene),
    b = ctx.fabric.batch(bench, false);
  const blue = lit(0x4f829c, 0.45);
  b.box(0, -12.84, 0, 70, 0.79, 47, metal(0x1b3347, 0.55, 0.37));
  b.box(0, -13.37, 0, 69.21, 0.39, 46.53, 0x436177);
  for (let i = -34; i <= 34; i += 2) b.box(i, -12.41, 0, 0.032, 0.021, 46, blue);
  for (let i = -22; i <= 22; i += 2) b.box(0, -12.41, i, 69, 0.024, 0.034, blue);
  for (const d of [-1, 1]) {
    b.box(34.89 * d, -12.343, 0, 0.081, 0.078, 46.83, 0x387e9c);
    b.box(0, -12.341, 23.33 * d, 69.91, 0.073, 0.078, 0x387e9c);
    for (let j = 0; j < 84; j++)
      b.box(-33.3 + j * 0.8, -12.35, 22.78 * d, 0.046, 0.056, j % 5 === 0 ? 0.74 : 0.32, 0x6799aa);
  }
  for (const x of [-28, -18, -12, 1, 13, 18, 26, 30]) {
    for (const z of [-15.8, 7.13]) {
      if (z > 0 && x >= 12 && x <= 25) continue;
      b.box(x, -7.9, z, 0.26, 9, 0.34, gun);
      b.box(x, -12.12, z, 0.95, 0.47, 0.93, steel);
      for (const k of [0, 1, 2]) {
        const y = types[k][3];
        const end = z < 0 ? -16.39 : zOf(k);
        b.box(x, y - 0.593, (z + end) * 0.5, 0.37, 0.231, Math.abs(z - end) + 0.84, 0x4e7287);
      }
    }
  }
  b.flush();
  let last = 0;
  return {
    mains,
    update(s: Frame, m: Metrics, up: number, hover: number | null): void {
      for (const layer of mains) layer.update(s, m, Math.max(0, s.t - last), up, hover);
      last = s.t;
    },
  };
}
