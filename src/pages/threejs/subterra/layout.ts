/* SPDX-License-Identifier: MIT */
import type { Vector3Tuple } from "three";
import { branches, offsetOf, types, zOf } from "./network.ts";

export interface Riser { x: number; z: number; side: number; zone: number }
export interface BranchLayout {
  main: Vector3Tuple[][];
  laterals: Vector3Tuple[][];
  shafts: Riser[];
}

export function trunkPath(k: number): Vector3Tuple[] {
  const y = types[k][3], z = zOf(k);
  const spine: Vector3Tuple[] = [
    [-32, y, z],
    [31.8, y, z],
    [32.24, y, z - 0.48],
    [32.24, y, -15.96],
    [31.8, y, -16.39],
    [-31.74, y, -16.39],
    [-32.17, y, -16.08],
    [-32.17, y, z - 0.61],
    [-32, y, z],
  ];
  return k === 2 ? spine.reverse() : spine;
}

export const junctions = [-14.43, -5.44, 1.25, 17.1];

/** 给水和供热从环管分出，雨水从街区支管汇回；池边支路沿池壁绕行。 */
export function branchLayout(k: number, zone: number): BranchLayout {
  const x = branches[zone][0] + offsetOf(k), y = types[k][3], z = zOf(k);
  const supply = k !== 2;
  const main: Vector3Tuple[][] = [], laterals: Vector3Tuple[][] = [], shafts: Riser[] = [];
  for (const end of [-16.47, 18.12]) {
    let pts: Vector3Tuple[] = [
      [x, y, z],
      [x, y, end],
    ];
    if (k === 2 && zone === 3 && end < 0) {
      pts = [
        [x, y, z],
        [x, y, 12.42],
        [26.76, y, 12.42],
        [26.76, y, 1.25],
        [x, y, 1.25],
        [x, y, end],
      ];
    }
    main.push(supply ? pts : pts.reverse());
  }
  for (const zz of junctions) {
    const side = zz < 0 ? -1 : 1;
    for (const d of [-1, 1]) {
      const v = x + d * 4.96;
      if (k === 2 && zz === 1.25 && zone >= 2) {
        // 池口接入汇水支路，避免在同一根主管内再画一根逆流细管。
        if (d === -1) {
          const px = zone === 2 ? 16.83 : 21.99;
          laterals.push([[px, -8.52, 3.19], [px, -8.52, 2.52], [px, y, 1.25], [x, y, 1.25]]);
        }
        continue;
      }
      const pts: Vector3Tuple[] = [
        [x, y, zz],
        [v - d * 0.37, y, zz],
        [v, y, zz + side * 0.31],
        [v, y, zz + side * 1.68],
        [v, y + 0.46, zz + side * 2.08],
      ];
      laterals.push(supply ? pts : pts.reverse());
      shafts.push({ x: v, z: zz + side * 2.08, side, zone });
    }
  }
  return { main, laterals, shafts };
}
