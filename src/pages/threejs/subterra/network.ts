/* SPDX-License-Identifier: MIT */
import { mod, clamp, mix } from '../../../shared/threejs/effects/math.ts';
import type * as T from 'three';
import type { Fabric } from '../../../shared/threejs/effects/fabric.ts';

export interface Context {
  scene: T.Scene;
  fabric: Fabric;
  pixels: { value: number };
}

export type View = 0 | 1 | 2 | 3 | 4;
export interface Frame {
  t: number;
  view: View;
  selected: number;
  zone: number;
  demand: number;
  rain: number;
  flow: boolean;
}
export interface Metrics {
  intensity: number;
  gross: number[];
  ratios: number[];
  sector: number;
  storage: number;
  pump: number;
}


export const types: [string, string, number, number][] = [
  ['生活给水', 'WATER', 0x19c5ff, -3.17],
  ['集中供热', 'HEATING', 0xff8942, -6.44],
  ['雨水回用', 'RAIN', 0x57f6b0, -10.16],
];
export const branches: [number, string, number][] = [
  [-24, '滨河西区', 0.22],
  [-8, '中央公园', 0.16],
  [8, '商务中心', 0.38],
  [24, '科创东区', 0.24],
];
const drivers = [
  0.62, 0.5, 0.42, 0.39, 0.43, 0.59, 0.85, 1.23, 1.41, 1.33, 1.21, 1.18, 1.26, 1.16, 0.98, 0.97,
  1.13, 1.22, 1.35, 1.23, 1.05, 0.97, 0.82, 0.71,
];
// 虚拟街区的日内需求曲线，按分区权重分配流量并驱动叶轮与水位。
export function sample(s: Frame): Metrics {
  const { demand, rain } = s;
  const hour = mod(s.t * .041 + 9.14, 24);
  const i = Math.floor(mod(hour, 24));
  const driver = mix(drivers[i], drivers[(i + 1) % 24], mod(hour));
  const intensity = rain * (0.32 + 0.68 * Math.sin((hour * Math.PI) / 12 - 1.61) ** 2);
  const gross = [
    (926 * driver * demand) / 100,
    469 * (0.65 + 0.35 * driver),
    21 + intensity * 4.36,
  ];
  const weights = branches.map(
    ([, , share]: [number, string, number], k: number): number => share * (0.91 + 0.09 * Math.sin(k * 1.62 + (Math.PI * hour) / 4)),
  );
  const sum = weights.reduce((a: number, b: number): number => a + b, 0);
  const ratios = weights.map((w: number): number => w / sum);
  const sector = ratios[s.zone] * gross[s.selected];
  const storage = clamp(0.18 + .29 * rain / 100 + intensity * .0051);
  const pump = Math.min(3, Math.max(1, Math.ceil(gross[0] / 548)));
  return { gross, ratios, intensity, sector, pump, storage };
}

export const offsetOf = (k: number): number => [0, .94, -1.21][k];
export const zOf = (k: number): number => [6.3, 9.88, 13.81][k];

export function nearestBranch(x: number, k: number): number {
  const centre = x - offsetOf(k);
  return branches.reduce((best: number, [at]: [number, string, number], i: number): number =>
    Math.abs(at - centre) < Math.abs(branches[best][0] - centre) ? i : best, 0);
}
