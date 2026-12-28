import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advance, belt, createTransport, deck, drop, duration, isDocked, pickup, sampleTransport, shelf, transfer,
  type Phase, type Pose,
} from "../src/pages/threejs/warehouse-agv/transport.ts";

const phases: readonly Phase[] = ["pickup", "loading", "loaded", "drop", "unloading", "returning"];
const cycleSeconds = phases.reduce((total: number, phase: Phase): number => total + duration[phase], 0);

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-7, `预期 ${expected}，实际 ${actual}`);
}

function pose(phase: Phase, progress: number): Pose {
  return sampleTransport({ phase, elapsed: duration[phase] * progress, cycle: 0 });
}

function sameCargo(a: Pose, b: Pose): void {
  close(a.cargoX, b.cargoX);
  close(a.cargoY, b.cargoY);
  close(a.cargoZ, b.cargoZ);
}

// 用车头方向的点积比较夹角，跨越正负 π 时航向数值会跳变。
function headingDot(a: Pose, b: Pose): number {
  return Math.cos(a.yaw) * Math.cos(b.yaw) + Math.sin(a.yaw) * Math.sin(b.yaw);
}

test("车辆精准停靠，装卸期间保持位置和朝向，返程回到取货点", (): void => {
  for (const phase of ["pickup", "loading", "drop", "unloading"] as const) {
    const start = phase === "pickup" || phase === "loading";
    const station = start ? pickup : drop;
    for (const progress of [0, 0.5, 1]) {
      const current = pose(phase, progress);
      close(current.x, station.x);
      close(current.z, station.z);
      close(-Math.sin(current.yaw), start ? 1 : -1);
    }
  }
  for (const [phase, next] of [["loaded", "drop"], ["returning", "pickup"]] as const) {
    const arrival = pose(phase, 1);
    const docked = pose(next, 0);
    close(arrival.x, docked.x);
    close(arrival.z, docked.z);
    close(headingDot(arrival, docked), 1);
  }
});

test("载货和返程各弯道方向连续，车头沿实际位移前进", (): void => {
  for (const phase of ["loaded", "returning"] as const) {
    const steps = Math.ceil(duration[phase] * 60);
    let previous = pose(phase, 0);
    for (let frame = 1; frame <= steps; frame += 1) {
      const current = pose(phase, frame / steps);
      const dx = current.x - previous.x;
      const dz = current.z - previous.z;
      assert.ok(headingDot(previous, current) > 0.998, `${phase} 第 ${frame} 帧转向突变`);
      assert.ok(dx * Math.cos(current.yaw) - dz * Math.sin(current.yaw) > 0);
      previous = current;
    }
  }
});

test("货物从输送带上车、随车到站再进入货架时交接位置连续", (): void => {
  for (let index = 1; index < phases.length; index += 1) {
    sameCargo(pose(phases[index - 1], 1), pose(phases[index], 0));
  }
  for (const [phase, handoff, height] of [["loading", 0.78, belt], ["unloading", 0.25, shelf]] as const) {
    const before = pose(phase, handoff - 1e-6);
    const after = pose(phase, handoff + 1e-6);
    assert.equal(before.onboard, phase === "unloading");
    assert.equal(after.onboard, phase === "loading");
    sameCargo(before, after);
    close(before.cargoX, before.x);
    close(before.cargoZ, before.z);
    close(before.cargoY, height);
    close(deck + before.lift, height);
  }
  const moving = pose("loaded", 0.5);
  assert.equal(moving.onboard, true);
  close(moving.cargoX, moving.x);
  close(moving.cargoY, deck);
  close(moving.cargoZ, moving.z);
  const stored = pose("returning", 1);
  assert.equal(stored.onboard, false);
  assert.ok(stored.cargoX > pose("returning", 0).cargoX);
  close(stored.cargoY, shelf);
  close(stored.cargoZ, drop.z);
});

test("自动模式连续运行两个完整循环，第三次取货时输送带已有新货物", (): void => {
  const vehicle = createTransport();
  for (let cycle = 0; cycle < 2; cycle += 1) {
    for (const phase of phases) {
      assert.deepEqual(vehicle, { phase, elapsed: 0, cycle });
      advance(vehicle, duration[phase], true);
    }
  }
  assert.deepEqual(vehicle, { phase: "pickup", elapsed: 0, cycle: 2 });
  const cargo = sampleTransport(vehicle);
  assert.equal(cargo.onboard, false);
  assert.ok(cargo.cargoX < pickup.x);
  close(cargo.cargoY, belt);
});

test("手动模式在两个工位都等待放行，行驶期间重复操作不会跳过阶段", (): void => {
  const vehicle = createTransport();
  for (const [station, handling, travel] of [["pickup", "loading", "loaded"], ["drop", "unloading", "returning"]] as const) {
    advance(vehicle, cycleSeconds, false);
    assert.equal(vehicle.phase, station);
    assert.ok(isDocked(vehicle.phase));
    assert.equal(vehicle.elapsed, 0);
    transfer(vehicle);
    assert.equal(vehicle.phase, handling);
    advance(vehicle, duration[handling] + 0.5, false);
    assert.equal(vehicle.phase, travel);
    assert.equal(isDocked(vehicle.phase), false);
    const snapshot = { ...vehicle };
    transfer(vehicle);
    assert.deepEqual(vehicle, snapshot);
    advance(vehicle, cycleSeconds, false);
  }
  assert.deepEqual(vehicle, { phase: "pickup", elapsed: 0, cycle: 1 });
});

test("跨阶段大步推进和分帧推进得到相同的周期、车姿与货物位置", (): void => {
  const total = 2 * cycleSeconds + duration.pickup + duration.loading + duration.loaded * 0.37;
  const single = createTransport();
  advance(single, total, true);
  assert.equal(single.phase, "loaded");
  assert.equal(single.cycle, 2);
  close(single.elapsed, duration.loaded * 0.37);
  const expected = sampleTransport(single);
  for (const steps of [37, 600, 4800]) {
    const vehicle = createTransport();
    for (let step = 0; step < steps; step += 1) advance(vehicle, total / steps, true);
    assert.equal(vehicle.phase, single.phase);
    assert.equal(vehicle.cycle, single.cycle);
    close(vehicle.elapsed, single.elapsed);
    const actual = sampleTransport(vehicle);
    close(actual.x, expected.x);
    close(actual.z, expected.z);
    close(headingDot(actual, expected), 1);
    sameCargo(actual, expected);
  }
});
