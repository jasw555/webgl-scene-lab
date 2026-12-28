/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { createPipeFlow } from "../../../shared/threejs/effects/pipeFlow.ts";
import { mount, metal, sign, glints, type Light } from "../../../shared/threejs/effects/fabric.ts";
import type { Context, Metrics, Frame } from "./network.ts";
import { tau } from "../../../shared/threejs/effects/math.ts";

const steel = 0x92afbd;
export interface Station {
  root: T.Group;
  update(s: Frame, m: Metrics): void;
}

export function house(ctx: Context): Station {
  const root = mount(ctx.scene, -24, -5.92, 14.55);
  const b = ctx.fabric.batch(root);
  const chrome = metal(0xb5d6df, 0.79, 0.23);
  const fan: T.Group[] = [],
    dots: Light[] = [];
  b.box(0, 0, 0, 12.11, 0.53, 8.14, 0x4c6879);
  b.box(0, 0.28, 0, 11.81, 0.095, 7.87, 0x283e51);
  for (let i = 0; i < 28; i++) b.box(-5.68 + i * 0.423, 0.345, 0, 0.041, 0.028, 7.57, 0x527589);
  const paths: T.Vector3Tuple[][] = [];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 3.46;
    b.box(x, 0.62, -0.28, 2.42, 0.51, 4.12, 0x516479);
    b.box(x, 0.932, -0.28, 2.17, 0.14, 3.87, steel);
    b.disc(x, 1.79, -0.83, 0.688, 2.02, 0x115786, 30, Math.PI / 2);
    for (let k = 0; k < 20; k++) {
      const a = (tau * k) / 20;
      b.box(
        x + 0.699 * Math.sin(a),
        1.79 + 0.699 * Math.cos(a),
        -0.81,
        0.044,
        0.13,
        1.74,
        0x35749e,
        0,
        0,
        -a,
      );
    }
    b.disc(x, 1.79, 0.31, 0.47, 0.37, chrome, 30, Math.PI / 2);
    b.disc(x, 1.79, 0.94, 0.912, 0.93, 0x197bac, 36, Math.PI / 2);
    b.hoop(x, 1.79, 1.426, 0.836, 0.087, chrome);
    b.disc(x, 1.79, 1.432, 0.757, 0.13, 0x071d2b, 36, Math.PI / 2);
    const g = mount(root, x, 1.79, 1.53),
      p = ctx.fabric.batch(g);
    for (let k = 0; k < 7; k++) {
      const a = (k * tau) / 7;
      p.box(
        0.413 * Math.sin(a),
        0.413 * Math.cos(a),
        0,
        0.23,
        0.54,
        0.105,
        0x84bfd9,
        0,
        0,
        -a - 0.24,
      );
    }
    p.disc(0, 0, 0.071, 0.196, 0.24, chrome, 20, Math.PI / 2);
    p.flush();
    fan.push(g);
    b.round(x, 2.72, -0.72, 1.08, 0.53, 0.91, 0.071, 0xadbdc4);
    b.box(x, 2.71, -0.24, 0.74, 0.262, 0.034, 0x081c2a);
    dots.push([x + 0.24, 2.7, -0.186, 0.43, 0x50ffd2]);
    sign(root, 'P-0' + (i + 1), 1.02, 0.32, [x, 0.609, 1.79], 0);
    paths.push([
      [x, 1.79, -3.07],
      [x, 1.79, -1.81],
    ]);
    paths.push([
      [x, 2.23, 0.91],
      [x, 3.32, 0.91],
      [x, 3.83, 1.29],
      [x, 3.85, 2.36],
    ]);
    b.disc(x, 3.12, 0.91, 0.33, 0.13, chrome, 16);
    b.disc(x, 2.89, 0.91, 0.341, 0.13, chrome, 16);
    b.hoop(x, 3.03, 1.36, 0.24, 0.048, 0xee6f26);
    b.pipe([x, 3.03, 1.07], [x, 3.03, 1.38], 0.062, 0xee6e29);
  }
  b.flush();
  paths.push([
    [-7, 1.79, -3.07],
    [4.4, 1.79, -3.07],
  ]);
  paths.push([
    [-4.55, 3.85, 2.36],
    [5.16, 3.85, 2.36],
    [6.42, 3.85, 1.36],
    [6.42, 3.85, -7.02],
    [6.42, 2.75, -8.25],
  ]);
  const feed = createPipeFlow(root, paths, { color: 0x17aaff, radius: .226, interval: 2.8, sides: 18 });
  glints(root, dots, ctx.pixels, 1.22);
  let last = 0;
  return {
    root,
    update(s: Frame, m: Metrics): void {
      feed.seek(s.t * 1.7, 1, s.flow);
      for (let i = 0; i < fan.length; i++) {
        if (s.t === 0) fan[i].rotation.z = 0;
        else if (i < m.pump) fan[i].rotation.z += (s.t - last) * 8.85;
      }
      last = s.t;
    },
  };
}
