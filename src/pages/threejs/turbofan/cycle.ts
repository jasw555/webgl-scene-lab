/* SPDX-License-Identifier: MIT */
import { clamp, tau } from "../../../shared/threejs/effects/math.ts";

export interface Cycle {
  k: number;
  lp: number;
  hp: number;
  temps: number[];
}

// 教学演示用的简化工况，低压轴与高压轴使用不同的参考转速。
export function cycle(throttle: number): Cycle {
  const k = clamp(throttle / 100);
  const n1 = 22 + 78 * k ** 0.84,
    n2 = 56 + 44 * k ** 0.81;
  const lp = n1 * 32,
    hp = n2 * 134;
  const ratio = 3.2 + 31 * k ** 1.5,
    tIn = 288;
  const compressor = tIn * (1 + (ratio ** 0.286 - 1) / 0.86);
  const hot = 940 + 805 * k;
  const temps = [
    tIn,
    tIn + 16 + 40 * k,
    compressor,
    hot,
    hot - (compressor - tIn) * 0.93,
    hot - (compressor - tIn) * 0.93 - 146 - 73 * k,
  ].map((v: number): number => v - 273.15);
  return { k, lp, hp, temps };
}

export interface Motion { low: number; high: number; flow: number }

export function motion(): Motion { return { low: .1, high: 0, flow: 0 }; }

export function advance(p: Motion, m: Cycle, dt: number): void {
  // 以原转速的 1/180 回放，油门变化只改变角速度，不重算既有相位。
  p.low = (p.low + dt * m.lp * tau / 10800) % tau;
  p.high = (p.high + dt * m.hp * tau / 10800) % tau;
  p.flow += dt * (.44 + m.k);
}
