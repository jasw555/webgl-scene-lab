import assert from "node:assert/strict";
import test from "node:test";
import { base, bayX, cycle, landZ, length, level, pickZ, slot, trailer, truckX, wheelAngle, yardZ } from "../src/pages/threejs/tideport/voyage.js";
import { levels, railZ, sample as mine } from "../src/pages/threejs/strata/geology.js";
import { sample as energy } from "../src/pages/threejs/heliostat/dispatch.js";
import { approach, duration, sample as flight } from "../src/pages/threejs/skyport/schedule.js";
import { cable, locate, sample as bridge, towers, vehicles, wave } from "../src/pages/threejs/span/loads.js";
import { cuts, feed, sample as distill } from "../src/pages/threejs/refinery/column.js";
import { point, program, show } from "../src/pages/threejs/drone-ballet/score.js";

function close(actual: number, expected: number, tolerance: number = 1e-7): void {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
}

test("无人码头 · 从吊具锁定到场桥落箱，四次交接保持位置与朝向连续", (): void => {
  const stages = [
    [5, 0, base, pickZ, 0],
    [41, 0, trailer, landZ, 0],
    [77, truckX, trailer, yardZ, Math.PI / 2],
    [108, bayX, slot, yardZ, Math.PI / 2],
  ];
  for (const [time, x, y, z, yaw] of stages) {
    for (const delta of [-1e-5, 0, 1e-5]) {
      const { cargo } = cycle(time + delta);
      close(cargo.x, x);
      close(cargo.y, y);
      close(cargo.z, z);
      close(cargo.yaw, yaw);
    }
  }
  close(cycle(41).y, trailer + level);
  close(cycle(77).ry, trailer + level);
  close(cycle(108).ry, slot + level);
});

test("无人码头 · 转弯时车货同向，空车闭环返回且车轮不倒转", (): void => {
  let turned = false;
  for (let t = 41; t < 77; t += .25) {
    const { cargo, agv } = cycle(t);
    assert.deepEqual(cargo, { ...agv, y: trailer });
    if (agv.yaw > 0 && agv.yaw < Math.PI / 2) turned = true;
  }
  assert.ok(turned);
  assert.deepEqual(cycle(length), cycle(0));
  for (const side of [-1, 1]) {
    close(wheelAngle(length - 1e-5, side), wheelAngle(length, side));
    for (let t = .25; t <= length; t += .25) {
      assert.ok(wheelAngle(t, side) <= wheelAngle(t - .25, side) + 1e-7);
    }
  }
});

test("智慧矿山 · 三层巷道的装车、卸料、回程及提升机循环相互独立", (): void => {
  for (const [level, depth] of levels.entries()) {
    const at = (t: number, slice: number = railZ): ReturnType<typeof mine> =>
      mine({ t, level, fan: 75, slice, load: 55 });
    assert.equal(at(0).level, depth);
    assert.equal(at(0).fill, 0);
    assert.equal(at(4).fill, 1);
    assert.ok(at(22).x > at(4).x);
    assert.equal(at(24).tip, 1);
    assert.equal(at(27).fill, 0);
    assert.equal(at(46).x, at(0).x);
    assert.equal(at(14).hoist, levels[2]);
    assert.equal(at(23).hoist, levels[1]);
    assert.equal(at(34).hoist, at(0).hoist);
    assert.ok(at(0).readings[level] > at(0, railZ + 24).readings[level]);
  }
});

test("塔式光热 · 白天追日蓄热，日落后停止聚光并由热罐继续供能", (): void => {
  const dawn = energy({ hour: 360 }), noon = energy({ hour: 720 });
  const dusk = energy({ hour: 1080 }), night = energy({ hour: 1200 });
  assert.equal(dawn.hot, 0);
  assert.ok(noon.tracking && noon.charge > 0 && noon.flux > 0);
  assert.ok(dusk.hot > noon.hot && night.hot < dusk.hot);
  assert.equal(night.flux, 0);
  assert.ok(!night.tracking && night.charge < 0 && night.out > 0);
  for (let hour = 360; hour <= 1380; hour += 5) {
    const { sun, ratio } = energy({ hour });
    close(Math.hypot(...sun), 1);
    assert.ok(ratio >= 0 && ratio <= 1);
  }
});

test("国际机场 · 起飞抬轮、收轮与进场接地前后连续，航段可循环回放", (): void => {
  assert.equal(approach(30).y, 0);
  assert.ok(approach(30).pitch > 0);
  assert.ok(approach(36).y > 0 && approach(36).gear < 1);
  assert.ok(approach(48).bank > 0 && approach(48).gear === 0);
  assert.ok(approach(22, true).climb < 0);
  assert.equal(approach(24, true).y, 0);
  assert.ok(approach(36, true).speed < approach(24, true).speed);
  for (const inbound of [0, 1]) {
    const at = (t: number): ReturnType<typeof flight> => flight({ t, inbound, offset: 3, night: 0 });
    assert.deepEqual(at(3), at(duration + 3));
    for (const t of inbound ? [21, 24] : [30, 34]) {
      const left = at(t + 3 - 1e-6), right = at(t + 3 + 1e-6);
      close(left.x, right.x, .001);
      close(left.y, right.y, .001);
      assert.ok(left.y >= 0 && right.y >= 0);
    }
  }
});

test("跨海大桥 · 双向车流、索塔约束、跨中振型与荷载联动", (): void => {
  const state = { t: 0, wind: 12, traffic: 60, measure: 0, mode: 0 };
  const { rate, stress } = bridge(state);
  assert.ok(bridge({ ...state, traffic: 100 }).stress > stress);
  for (const x of [-towers, towers]) {
    close(wave(x, 2.1, state), 0);
    close(cable(x - 1e-6), cable(x + 1e-6), 1e-5);
  }
  assert.ok(wave(0, 0, state) > 0);
  close(wave(0, 1 / rate, state), wave(0, 0, state));
  close(wave(0, 0, { ...state, mode: 1 }), 0);
  const [west, east] = vehicles;
  assert.ok(locate(west, 1) < locate(west, 0) && locate(east, 1) > locate(east, 0));
});

test("原油分馏塔 · 切换油种保留塔盘位置，沿塔逐级定位且可停流", (): void => {
  for (const index of feed.keys()) {
    let last = Infinity, total = 0;
    for (const cut of cuts.keys()) {
      const part = distill({ feed: index, cut, ratePct: 65 });
      assert.equal(part.item, cuts[cut]);
      assert.ok(part.height < last);
      close(part.flow, .65);
      total += part.value;
      last = part.height;
    }
    assert.equal(total, 100);
  }
  assert.equal(distill({ feed: 0, cut: 0, ratePct: 0 }).flow, 0);
});

test("无人机光影秀 · 四段编队逐灯插值，首尾接缝及时间偏移保持连续", (): void => {
  const formations = program.map((_: string, i: number): number[] => [0, 0, 0, i * 2, 3, 4 - i]);
  const at = (t: number): number[] => point(formations, show({ t, offset: 0 }), 1);
  for (const i of program.keys()) {
    const t = 10 * i, next = (i + 1) % program.length;
    close(at(t + 5)[0], i * 2);
    close(at(t + 7.5)[0], i + next);
    close(at(t + 10)[2], 4 - next);
    for (const axis of [0, 1, 2]) close(at(t - 1e-6)[axis], at(t + 1e-6)[axis], 1e-5);
  }
  assert.equal(show({ t: 1, offset: -2 }).i, 3);
});
