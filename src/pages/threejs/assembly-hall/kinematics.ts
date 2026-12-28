import { MathUtils, Vector3 } from "three";
import { mix } from "../../../shared/threejs/effects/math.ts";
import { outward, step, feedCenter, feedYaw, type Fitment, type Cycle } from "./cycle.ts";

export type Operation = "weld" | "paint" | "door" | "torque" | "scan";
export interface ArmSpec { id: string; kind: Operation; side: number }
export const stations: Record<Operation, string> = {
  weld: "焊装", paint: "喷涂", door: "车门装配", torque: "拧紧", scan: "光学检测",
};
export const arms: ArmSpec[] = [
  { id: "D01", kind: "door", side: 1 },
  { id: "W01", kind: "weld", side: 1 }, { id: "W02", kind: "weld", side: -1 },
  { id: "P01", kind: "paint", side: 1 }, { id: "P02", kind: "paint", side: -1 },
  { id: "M01", kind: "torque", side: 1 }, { id: "M02", kind: "torque", side: -1 },
  { id: "Q01", kind: "scan", side: 1 }, { id: "Q02", kind: "scan", side: -1 },
];

export interface Command {
  base: Vector3;
  tip: Vector3;
  yaw: number;
  elevation: number;
  spin: number;
  active: boolean;
  status: string;
}

function handleDoor(t: number, door: Fitment, travel: number): Command {
  const back = step(t, 15.6, 21.7);
  const yaw = mix(door.yaw, feedYaw, back);
  const tip = door.center.clone();
  tip.x -= travel;
  tip.lerp(feedCenter, back).addScaledVector(outward(yaw), door.gap);
  tip.y += .48 * Math.sin(back * Math.PI);
  return { base: new Vector3(-10.71, 0, 2.67), tip, yaw, elevation: 0, spin: 0,
    active: door.suction, status: door.stage };
}

export function command(arm: ArmSpec, c: Cycle, door: Fitment): Command {
  const { kind, side } = arm;
  const { second: t, bands } = c;
  if (kind === "door") return handleDoor(t, door, c.travel);
  const yaw = side > 0 ? 0 : Math.PI;
  if (kind === "weld") {
    const pulse = Math.min(t, 16);
    const u = pulse % 2;
    const n = Math.min(7, Math.floor(pulse / 2));
    const k = Math.min(7, n + step(u, 1.28, 1.95)) * (1 - step(t, 16, 23));
    const x = -9 + side * (1.08 - .31 * k);
    const active = t < 16 && u > .6 && u < 1.05;
    const h = .34 * (1 - step(u, .12, .57) + step(u, 1.05, 1.47));
    return { base: new Vector3(-9 - .45 * side, 0, 8.8 + side * 2.65),
      tip: new Vector3(x, 1.8 + .05 * Math.sin(k * .4), 8.8 + side * (.9 + h)),
      yaw, elevation: .13, spin: 0, active, status: active ? "脉冲点焊" : t < 16 ? "焊点寻位" : "焊枪退回" };
  }
  if (kind === "paint") {
    const retreat = step(t, 16, 17.2);
    const a = step(t, 5.24, 6.12), b = step(t, 10.4, 11.3);
    const k = bands[0] - bands[1] + bands[2] - step(t, 17.2, 23.8);
    const x = 4.9 * (k - .5);
    const y = 2.64 - .73 * a - .47 * b + .65 * retreat - .65 * step(t, 22, 24);
    const z = .41 + .78 * a + .27 * retreat - 1.05 * step(t, 22, 24);
    const active = t >= .6 && t < 16;
    const angle = 1.39 - 1.28 * a + 1.28 * step(t, 22, 24);
    return { base: new Vector3(x - side * .32, .34, 8.8 + side * 2.35),
      tip: new Vector3(x, y + 1.2 * step(t, 22, 24), 8.8 + side * z), yaw, elevation: angle,
      spin: 0, active, status: active ? ["车顶喷涂", "侧围喷涂", "门槛喷涂"][t < 5.6 ? 0 : t < 10.9 ? 1 : 2] : "喷枪待机" };
  }
  if (kind === "torque") {
    const x = side > 0 ? 1.46 : -1.42;
    const press = step(t, 8.1, 9.7) - step(t, 14.2, 16.1);
    const active = t > 9.7 && t < 14.2;
    return { base: new Vector3(x - side * 1.23, 0, side * 2.85),
      tip: new Vector3(x, 1.17 + .32 * (1 - press), side * (1.47 - .54 * press)),
      yaw, elevation: .13 * (1 - press), spin: MathUtils.clamp(t - 9.7, 0, 4.5) * Math.PI * 6,
      active, status: active ? "轮毂拧紧" : t < 9.7 ? "等待合装" : "复核完成" };
  }
  const progress = step(t, .5, 15.8) - step(t, 17, 23.6);
  const pull = 1 - step(t, 0, .9) + step(t, 15.7, 17);
  const x = 9 + (progress - .5) * side * 3.81;
  const active = t > .85 && t < 15.8;
  return { base: new Vector3(9 - side * .21, 0, side * 2.65),
    tip: new Vector3(x, 2.04 + .38 * Math.sin(progress * Math.PI), side * (1.08 + .32 * pull)),
    yaw, elevation: .45, spin: 0, active, status: active ? "扫描车身" : "探头回程" };
}

export const upper = 1.59, fore = 1.67, offset = .52;
export interface Pose { shoulder: Vector3; elbow: Vector3; wrist: Vector3; turn: number; lift: number; reach: number }

// 在基座与腕心所在的竖直平面求肘上解。工具轴独立于前臂，末端朝向由工装给定。
export function solve(cmd: Command): Pose {
  const shoulder = cmd.base.clone();
  shoulder.y += .94;
  const wrist = cmd.tip.clone().addScaledVector(outward(cmd.yaw, cmd.elevation), offset);
  const delta = wrist.clone().sub(shoulder);
  const turn = Math.atan2(-delta.z, delta.x);
  const r = Math.hypot(delta.x, delta.z);
  const d = delta.length();
  const cosine = (d * d + upper * upper - fore * fore) / (2 * d * upper);
  const lift = Math.atan2(delta.y, r) + Math.acos(MathUtils.clamp(cosine, -1, 1));
  const elbow = new Vector3(upper * Math.cos(lift) * Math.cos(turn), upper * Math.sin(lift),
    -upper * Math.cos(lift) * Math.sin(turn)).add(shoulder);
  const reach = Math.atan2(wrist.y - elbow.y, r - upper * Math.cos(lift));
  return { shoulder, elbow, wrist, turn, lift, reach };
}
