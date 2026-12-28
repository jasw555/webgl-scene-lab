/* SPDX-License-Identifier: MIT */
import { fieldMM, offsetMM, type Flaw } from "./volume.ts";

export const modes = ["透射", "实体", "剖切", "断层", "扫描"];

export function setView(view: number, values: Record<string, number>): void {
  // 正交机位的法向与观察轴一致，斜切仍可用两个角度自由调节。
  values.mode = view === 0 ? 0 : view === 4 ? 2 : 3;
  values.az = [20, 0, 0, 90, 32][view];
  values.tilt = [18, 90, 0, 0, 28][view];
  values.depth = view === 4 ? 1 : 0;
}

export function setControl(key: string, values: Record<string, number>): void {
  if (key === "density" || key === "mode") return;
  if (values.mode === 4 && key === "depth") values.mode = 3;
  if (values.mode < 2) values.mode = 2;
}

export function sectionNormal(az: number, tilt: number): [number, number, number] {
  const a = az * Math.PI / 180, t = tilt * Math.PI / 180;
  return [Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)];
}

export function scanDepth(time: number): number {
  return fieldMM * .3 * Math.sin(time * Math.PI / 5);
}

export function flawSection({ voxel }: Flaw): Record<string, number> {
  return { mode: 2, az: 0, tilt: 0, depth: offsetMM(voxel[2]) };
}
