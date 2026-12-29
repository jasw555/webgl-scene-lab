/* SPDX-License-Identifier: MIT */
import { BAY_WIDTH, FULL_LIFT, SILL_Y, SITE_DATUM } from "./engine/site.ts";

export const profiles = [
  { label: "常规", level: 142.4, gates: [68, 32, 14] },
  { label: "汛期", level: 145.4, gates: [77, 88, 75] },
  { label: "枯水", level: 139.1, gates: [8, 20, 8] },
  { label: "闭闸", level: 142.4, gates: [0, 0, 0] },
];
export const keys = ["gate1", "gate2", "gate3"] as const;

export function applyProfile(index: number, values: Record<string, number>): void {
  const profile = profiles[index];
  values.level = profile.level;
  for (const [i, key] of keys.entries()) values[key] = profile.gates[i];
}

// 演示采用闸下出流和堰流两种近似，取较小值。仅供水面动画使用。
function discharge(opening: number, head: number): number {
  const lift = Math.min(opening * FULL_LIFT, head);
  const underflow = .62 * BAY_WIDTH * lift * Math.sqrt(2 * 9.81 * (head - lift * .5));
  return Math.min(underflow, 1.7 * BAY_WIDTH * head ** 1.5);
}

export interface Flow {
  openings: number[];
  flows: number[];
  level: number;
  head: number;
  tail: number;
}

export function initialFlow(): Flow {
  return { openings: [0, 0, 0], flows: [0, 0, 0], level: 0, head: 0, tail: 0 };
}

// 开度和水位在场景时间中限速推进；暂停调节时直接显示新的稳定断面。
export function advance(flow: Flow, values: Record<string, number>, dt: number, snap: boolean): boolean {
  const step = (x: number, goal: number, rate: number): number =>
    snap ? goal : x + Math.max(-rate * dt, Math.min(rate * dt, goal - x));
  const previous = flow.level;
  flow.level = step(previous, values.level - SITE_DATUM, 2.1);
  flow.head = Math.max(0, flow.level - SILL_Y);
  let changed = previous !== flow.level;
  let total = 162 * Math.min(1, flow.head / 6);
  for (const [i, key] of keys.entries()) {
    const opening = step(flow.openings[i], Math.max(0, Math.min(1, values[key] / 100)), .42);
    if (opening !== flow.openings[i]) changed = true;
    flow.openings[i] = opening;
    flow.flows[i] = discharge(opening, flow.head);
    total += flow.flows[i];
  }
  flow.tail = .5 + (1.3 * total) / (1150 + total);
  return changed;
}
