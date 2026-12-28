import { MathUtils, Path, Vector2 } from "three";

export const pickup = { x: -7.5, z: -5.5 };
export const drop = { x: 6.8, z: -1.5 };
export const deck = 0.68;
export const belt = 0.96;
export const shelf = 1.06;

export const captions = {
  pickup: "等待装货", loading: "输送带装货", loaded: "载货前往货架",
  drop: "等待卸货", unloading: "货架卸货", returning: "空车返程",
};
export type Phase = keyof typeof captions;
export interface Transport { phase: Phase; elapsed: number; cycle: number }

const next: Record<Phase, Phase> = {
  pickup: "loading", loading: "loaded", loaded: "drop",
  drop: "unloading", unloading: "returning", returning: "pickup",
};

// 圆弧与直道相切，取货、卸货停靠点都在直道上。地面标线和车体共用同一条路径。
const radius = 1.25;
const south = 4.6;
const north = -6.95;
const right = drop.x - radius;
const left = pickup.x + radius;
const quarter = Math.PI / 2;
export const route = new Path();
route.moveTo(pickup.x, pickup.z);
route.lineTo(pickup.x, south - radius);
route.absarc(left, south - radius, radius, Math.PI, quarter, true);
route.absarc(right, south - radius, radius, quarter, 0, true);
route.lineTo(drop.x, drop.z);
const outbound = route.getLength();
route.absarc(right, north + radius, radius, 0, -quarter, true);
route.absarc(left, north + radius, radius, -quarter, -Math.PI, true);
route.lineTo(pickup.x, pickup.z);
const length = route.getLength();
const ramp = 0.85;
export const duration: Record<Phase, number> = {
  pickup: 1.2, loading: 3.8, loaded: outbound / 2.3 + ramp,
  drop: 1.2, unloading: 2.9, returning: (length - outbound) / 2.6 + ramp,
};

export function createTransport(): Transport { return { phase: "pickup", elapsed: 0, cycle: 0 }; }

export function isDocked(phase: Phase): boolean { return phase === "pickup" || phase === "drop"; }

export function transfer(vehicle: Transport): void {
  if (!isDocked(vehicle.phase)) return;
  vehicle.phase = next[vehicle.phase];
  vehicle.elapsed = 0;
}

/** 手动模式只在工位等待许可。跨帧的剩余时间传给下一阶段，避免变速造成漂移。 */
export function advance(vehicle: Transport, delta: number, automatic: boolean): void {
  if (!Number.isFinite(delta) || delta <= 0) return;
  while (delta > 0) {
    if (!automatic && isDocked(vehicle.phase)) return;
    const remaining = duration[vehicle.phase] - vehicle.elapsed;
    if (delta < remaining) {
      vehicle.elapsed += delta;
      return;
    }
    delta -= remaining;
    vehicle.phase = next[vehicle.phase];
    if (vehicle.phase === "pickup") vehicle.cycle++;
    vehicle.elapsed = 0;
  }
}

function travel(t: number, total: number): number {
  // 匀加速、巡航、匀减速三段积分后归一化。
  const area = total - ramp;
  if (t < ramp) return t * t / (2 * ramp * area);
  if (t > total - ramp) return 1 - (total - t) ** 2 / (2 * ramp * area);
  return (t - ramp / 2) / area;
}

export interface Pose {
  x: number; z: number; yaw: number; lift: number;
  cargoX: number; cargoY: number; cargoZ: number; onboard: boolean; incomingX: number | null;
}

const point = new Vector2();
const tangent = new Vector2();
export function sampleTransport({ phase, elapsed }: Transport): Pose {
  const t = elapsed / duration[phase];
  let distance = 0;
  if (phase === "loaded") distance = outbound * travel(elapsed, duration.loaded);
  if (phase === "drop" || phase === "unloading") distance = outbound;
  if (phase === "returning") distance = outbound + (length - outbound) * travel(elapsed, duration.returning);
  route.getPoint(distance / length, point);
  route.getTangent(distance / length, tangent);
  const yaw = -Math.atan2(tangent.y, tangent.x);
  const pose: Pose = { incomingX: null, x: point.x, z: point.y, yaw, lift: 0, cargoX: point.x, cargoY: deck, cargoZ: point.y, onboard: true };
  if (phase === "pickup" || phase === "loading") {
    const p = phase === "loading" ? t : 0;
    pose.lift = (belt - deck) * MathUtils.smoothstep(p, 0, 0.28) * (1 - MathUtils.smoothstep(p, 0.78, 1));
    pose.cargoX = MathUtils.lerp(-14.85, pickup.x, MathUtils.smoothstep(p, 0, 0.78));
    pose.cargoY = p < 0.78 ? belt : deck + pose.lift;
    pose.onboard = p >= 0.78;
  } else if (phase === "unloading") {
    pose.lift = (shelf - deck) * MathUtils.smoothstep(t, 0, 0.25) * (1 - MathUtils.smoothstep(t, 0.68, 1));
    pose.cargoX = MathUtils.lerp(drop.x, 10.6, MathUtils.smoothstep(t, 0.25, 1));
    pose.cargoY = t < 0.25 ? deck + pose.lift : shelf;
    pose.onboard = t <= 0.25;
  } else if (phase === "returning") {
    // 已卸下的包裹继续进入货架深处，下一件包裹从月台内送出。
    pose.incomingX = MathUtils.lerp(-16.95, -14.85, MathUtils.smoothstep(t, 0.67, 0.97));
    pose.cargoX = 10.6 + MathUtils.smoothstep(elapsed, 0, 0.85) * 1.4;
    pose.cargoY = shelf;
    pose.cargoZ = drop.z;
    pose.onboard = false;
  }
  return pose;
}
