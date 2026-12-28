/* SPDX-License-Identifier: MIT */
import type * as T from "three";
import type { Fabric } from "../../../shared/threejs/effects/fabric.ts";
import { clamp, tau } from "../../../shared/threejs/effects/math.ts";

export interface Context {
  scene: T.Scene;
  fabric: Fabric;
  pixels: { value: number };
}

export type View = 0 | 1 | 2 | 3 | 4;
export interface Frame {
  view: View;
  rack: number;
  t: number;
  flow: number;
  load: number;
}
interface Rack { junction: number; utilization: number }
export interface Metrics { row: Rack[]; active: Rack; used: number }

export const numberOf = (i: number): string => String(i + 1).padStart(2, "0");
export const rackName = (i: number): string => "ABCD"[Math.floor(i / 8)] + numberOf(i % 8);
export const position = (i: number): T.Vector3Tuple => [((i % 8) - 3.5) * 1.82, 0, (Math.floor(i / 8) - 1.5) * 4.55];
export const face = (i: number): number => Math.floor(i / 8) % 2 === 0 ? 1 : -1;
export const slotY = (slot: number): number => 2.01 + (4.5 - slot) * .334;
export const gpuPosition = (j: number): T.Vector3Tuple => [((j % 4) - 1.5) * 2.43, 1.13, Math.floor(j / 4) * 3.1 - 2.34];

// 沿用原场景的演示热模型。一个机柜装十台八卡服务器，流量、温度只用于驱动场景。
export function compute({ t, load, flow, rack }: Frame): Metrics {
  const supply = 21 + .25 * Math.sin(t * .034);
  const base = load * (1 + .058 * Math.sin(t * .53) + .045 * Math.sin(t * .242));
  let used = 0;
  const row = Array.from({ length: 32 }, (_: unknown, i: number): Rack => {
    const utilization = clamp(base + 5.6 * Math.sin(t * .124 + i * 7.4) + 4.5 * Math.cos(t * .42 + i * .73), 0, 100);
    const kw = 4.1 + 80 * (.082 + .52 * utilization / 100);
    const local = flow / 32 * (1 + .038 * Math.sin(i * tau / 32));
    const outlet = supply + .91 * kw / (4.186 * local / 3.6);
    const junction = outlet + 8 + utilization / 100 * 31.2 * (148 / flow) ** .31 + 2 * Math.sin(i * 3.88);
    used += utilization;
    return { utilization, junction };
  });
  return { row, used: used / row.length, active: row[rack] };
}
