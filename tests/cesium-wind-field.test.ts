import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advect, bounds, eye, generateField, height, inside, interpolate, layers, measurement, width,
} from "../src/pages/cesium/wind-field/field.ts";

test("风场网格按北到南排布，四角可读，范围外拒绝采样", (): void => {
  const field = generateField(12, layers[0]);
  const { west, east, north, south } = bounds;
  const vector = { east: 0, north: 0 };
  assert.equal(field.length, width * height * 2);
  for (const [lon, lat, i] of [[west, north, 0], [east, north, width - 1], [west, south, width * (height - 1)], [east, south, width * height - 1]]) {
    assert.equal(interpolate(field, lon, lat, vector), true);
    assert.equal(vector.east, field[2 * i]);
    assert.equal(vector.north, field[2 * i + 1]);
  }
  assert.equal(interpolate(field, west - .01, 18, vector), false);
  assert.equal(inside(120, north + .01), false);
  assert.equal(inside(120, NaN), false);
});

test("风眼沿合成路径向西北移动，不同层尺度不同且风向满足北半球气旋旋向", (): void => {
  const center = eye(12);
  assert.ok(eye(24).lon < center.lon && center.lon < eye(0).lon);
  assert.ok(eye(24).lat > center.lat && center.lat > eye(0).lat);
  const speeds = layers.map((layer): number => {
    const field = generateField(12, layer);
    const east = measurement(field, { ...center, lon: center.lon + 1.2 });
    assert.ok(east.speed > 20 && east.speed < 60);
    assert.ok(Math.abs(east.bearing - 180) < 20);
    assert.ok(measurement(field, center).speed < 2);
    return east.speed;
  });
  assert.ok(speeds[1] > speeds[0] && speeds[0] > speeds[2]);
  const before = measurement(generateField(0, "近地面"), center);
  assert.ok(before.speed > 8);
});

test("粒子按气流而非来向推进，东西位移随纬度变化，时间步长可拆分", (): void => {
  const low = { lon: 120, lat: 0 }, high = { lon: 120, lat: 60 };
  const wind = { east: 12, north: 0 };
  advect(low, wind, .06);
  advect(high, wind, .03);
  advect(high, wind, .03);
  assert.ok(low.lon > 120);
  assert.ok(Math.abs((high.lon - 120) / (low.lon - 120) - 2) < 1e-9);
  assert.equal(high.lat, 60);
});
