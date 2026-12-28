import { MathUtils, Vector3 } from "three";
import { mix } from "../../../shared/threejs/effects/math.ts";

export const period = 24;
export const pitch = 9;
export const transferStart = 17.28;
export const step = (time: number, a: number, b: number): number => MathUtils.smoothstep(time, a, b);
export const datum = .82;
export const hinge = new Vector3(.94, .72, .91);
export const grip = new Vector3(-.56, -.065, .011);
export const vertical = new Vector3(0, 1, 0);
export const feedYaw = 1.77;
export const feedCenter = new Vector3(-11.32, 1.46, 4.61);
export interface Cycle {
  time: number;
  second: number;
  round: number;
  travel: number;
  lift: number;
  chassis: number;
  bands: [number, number, number];
}

export function cycle(time: number, round = Math.floor(time / period)): Cycle {
  const second = time - period * round;
  const raise = .24 * step(second, 1.5, 9.3);
  return {
    time, second, round, travel: pitch * step(second, transferStart, period),
    lift: raise * (1 - step(second, 14.5, 17)),
    chassis: .58 + raise,
    bands: [step(second, .6, 5.6), step(second, 5.8, 10.8), step(second, 11, 16)],
  };
}

export function slotOf(index: number, round: number, count: number): number {
  return (index + round) % count - 2;
}

export interface Fitment {
  center: Vector3;
  hinge: Vector3;
  yaw: number;
  gap: number;
  suction: boolean;
  stage: string;
}

export function outward(yaw: number, elevation = 0): Vector3 {
  return new Vector3(Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation));
}

// 从同一个吸附点反推铰链和末端位姿。即使逆向拖动时间，也没有瞬间换父节点的误差。
export function fitment(c: Cycle): Fitment {
  const t = c.second;
  const seated = new Vector3(-pitch + hinge.x + c.travel, datum + hinge.y, hinge.z);
  const approach = seated.clone().add(grip.clone().applyAxisAngle(vertical, .42));
  const pick = step(t, 3, 4.9);
  const move = step(t, 4.6, 10);
  const lock = step(t, 10, 13);
  const yaw = mix(feedYaw, .42, move) * (1 - lock);
  const center = feedCenter.clone().lerp(approach, move);
  center.y += .38 * (pick - step(t, 8, 10));
  center.x += .12 * Math.sin(move * Math.PI);
  center.z -= .33 * (pick - move);
  const lever = grip.clone().applyAxisAngle(vertical, yaw);
  if (t >= 10) center.copy(seated).add(lever);
  const axis = t < 10 ? center.clone().sub(lever) : seated;
  const gap = .48 * (1 - step(t, 0, 2.2) + step(t, 13.7, 15.6));
  const stage = t < 2.2 ? "抓手接近" : t < 3 ? "吸附车门" : t < 4.9 ? "提起车门" : t < 10 ? "搬运对位"
    : t < 13 ? "铰链合门" : t < 13.7 ? "紧固定位" : t < transferStart ? "松开回程" : "移送补料";
  return { center, hinge: axis, yaw, gap, suction: t >= 2.2 && t < 13.7, stage };
}

export function carrierX(index: number, count: number, c: Cycle): number {
  return pitch * slotOf(index, c.round, count) + c.travel;
}
