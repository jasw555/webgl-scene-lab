import { strict as assert } from "node:assert";
import { test } from "node:test";
import { height, profiles, TunnelFlow, width, type Profile } from "../src/pages/threejs/wind-tunnel/flow.ts";

test("风洞三种截面分别占据不同格点，移动后保持在通道内", (): void => {
  const flow = new TunnelFlow();
  const areas = new Set<number>();
  for (const id of ["cylinder", "pier", "ellipse"] as const) {
    flow.move(50, height / 2, id);
    const area = flow.solid.reduce((sum: number, x: number): number => sum + x, 0);
    assert.ok(area > 200 && area < 340);
    areas.add(area);
    flow.move(-500, 500, id);
    assert.ok(flow.x > profiles[id].rx);
    assert.ok(flow.y + profiles[id].ry < height);
    assert.equal(flow.solid[flow.y * width + flow.x], 1);
    assert.equal(flow.solid[height / 2 * width + 50], 0);
  }
  assert.equal(areas.size, 3);
});

test("流场按固定时间步推进，分帧、停帧和重建结果一致", (): void => {
  const a = new TunnelFlow(), b = new TunnelFlow();
  const initial = a.u.slice();
  a.advance(0);
  assert.deepEqual(a.u, initial);
  a.advance(22);
  b.advance(9);
  b.advance(13);
  assert.deepEqual(a.u, b.u);
  assert.deepEqual(a.v, b.v);
  assert.deepEqual(a.pressure, b.pressure);
  assert.notDeepEqual(a.u, initial);
  assert.deepEqual(new TunnelFlow().u, initial);
});

test("暂停时拖动不会在整个拖动路径留下静止的格点", (): void => {
  const flow = new TunnelFlow();
  const spot = 44 * width + 110;
  const velocity = [flow.u[spot], flow.v[spot]];
  for (let x = 50; x <= 150; x += 5) flow.move(x, 44, "cylinder");
  assert.deepEqual([flow.u[spot], flow.v[spot]], velocity);
});

test("快速拖动和变速后气流仍绕过障碍，迎风面和背风面存在压差", (): void => {
  const flow = new TunnelFlow();
  const ids: Profile[] = ["pier", "cylinder", "ellipse"];
  for (let i = 0; i < 18; i++) {
    flow.inlet = i % 2 ? 0.108 : 0.045;
    flow.move(i * 7, 45 + 32 * Math.sin(i), ids[i % 3]);
    flow.advance(3);
  }
  flow.move(64, 44, "pier");
  flow.advance(150);
  assert.ok(flow.u.every(Number.isFinite) && flow.v.every(Number.isFinite) && flow.pressure.every(Number.isFinite));
  const center = flow.y * width + flow.x;
  assert.equal(flow.u[center], 0);
  assert.equal(flow.v[center], 0);
  assert.ok(Math.abs(flow.u[width] - flow.inlet) < 1e-6);
  assert.ok(flow.pressure[center - 9] > flow.pressure[center + 9]);
  assert.ok(flow.v[center - 10 + width * 9] > 0 && flow.v[center - 10 - width * 9] < 0);
});
