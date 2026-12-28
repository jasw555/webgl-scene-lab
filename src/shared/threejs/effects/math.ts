/* SPDX-License-Identifier: MIT */
export const tau = 2 * Math.PI;
export const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
export const mix = (a: number, b: number, f: number): number => a + (b - a) * f;
export const mod = (v: number, n = 1): number => ((v % n) + n) % n;
export function seed(initial: number): () => number {
  let s = initial >>> 0;
  return (): number => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const deg = (v: number): number => v * Math.PI / 180;
export function smooth(a: number, b: number, x: number): number {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
}

export const angle = (from: number, to: number): number => from + mod(to - from + Math.PI, tau) - Math.PI;

// 梯形速度曲线积分，使搬运设备在两端平滑起停。
export function ramp(a: number, b: number, x: number, acc: number = 0.22): number {
  const k = clamp((x - a) / (b - a)),
    f = clamp(acc, 0.0001, 0.5),
    d = 1 - f;
  return k < f
    ? (k * k) / (2 * f * d)
    : k > 1 - f
      ? 1 - ((1 - k) * (1 - k)) / (2 * f * d)
      : (k - f / 2) / d;
}
export function keys(t: number, frames: number[][], fn: typeof ramp = ramp): number {
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1] = frames[i],
      [t0, v0] = frames[i - 1];
    if (t <= t1) return mix(v0, v1, fn(t0, t1, t));
  }
  return frames[frames.length - 1][1];
}
export function pose(eye: number[], at: number[], fov: number = 40): number[] {
  const [dx, dy, dz] = eye.map((v: number, i: number): number => v - at[i]);
  return [
    ...at,
    Math.atan2(dx, dz),
    Math.atan2(dy, Math.hypot(dx, dz)),
    Math.hypot(dx, dy, dz),
    fov,
  ];
}
export function blendPose(a: number[], b: number[], f: number): number[] {
  return a.map((x: number, i: number): number => mix(x, i === 3 ? angle(x, b[i]) : b[i], f));
}
