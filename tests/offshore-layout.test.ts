import assert from "node:assert/strict";
import { test } from "node:test";
import { cablePath, feeder, station, units } from "../src/pages/cesium/offshore-wind/layout.ts";

test("二十台风机分四排布置，隔排向东错开 36 米", (): void => {
  assert.deepEqual(station, { id: 0, x: -235, y: -153 });
  assert.equal(units.length, 20);
  for (const [index, site] of units.entries()) {
    const row = Math.floor(index / 5);
    assert.equal(site.id, index + 1);
    assert.equal(site.x, [-376, -340, -376, -340][row] + (index % 5) * 188);
    assert.equal(site.y, [0, 179, 358, 537][row]);
  }
});

test("高亮从所选机组沿同列逐段抵达升压站，排除送出海缆", (): void => {
  assert.deepEqual(feeder(1), [1]);
  assert.deepEqual(feeder(5), [5]);
  assert.deepEqual(feeder(6), [6, 1]);
  assert.deepEqual(feeder(18), [18, 13, 8, 3]);
  assert.deepEqual(feeder(20), [20, 15, 10, 5]);
  for (const id of [0, -1, 1.5, 21, Number.NaN, Infinity]) assert.deepEqual(feeder(id), []);
});

test("所有海缆在海床连续相接，汇入升压站后从站中心向东南送出", (): void => {
  const outgoing = cablePath(station);
  assert.deepEqual(outgoing[0], [-235, -153, -28]);
  assert.deepEqual(outgoing.at(-1), [515, -492, -28]);
  for (const site of [station, ...units]) {
    const path = cablePath(site);
    assert.deepEqual(path[0], [site.x, site.y, -28]);
    for (const [x, y, z] of path) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      assert.equal(z, -28);
    }
    if (site.id === 0) continue;
    const next = site.id > 5 ? units[site.id - 6] : station;
    assert.deepEqual(path.at(-1), cablePath(next)[0]);
  }
});

test("第一排海缆按列弯向升压站，其余各排沿南北向平滑转弯", (): void => {
  const first = cablePath(units[0]);
  assert.deepEqual(first[(first.length - 1) / 2], [-312.25, -70.5, -28]);
  const second = cablePath(units[5]);
  assert.deepEqual(second[(second.length - 1) / 2], [-358, 89.5, -28]);
  assert.deepEqual(second[(second.length - 1) / 4], [-345.625, 132.46875, -28]);
  assert.deepEqual(cablePath({ id: 21, x: 0, y: 0 }), []);
});
