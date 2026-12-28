import assert from "node:assert/strict";
import { test } from "node:test";
import { createRotor, createStation, createTower } from "../src/pages/cesium/offshore-wind/models.ts";

test("风场合批几何的颜色、法线与索引完整，顶点未超过 16 位索引上限", (): void => {
  for (const make of [createRotor, createStation, createTower]) {
    const { attributes, indices, boundingSphere } = make();
    const positions = attributes.position?.values;
    const normals = attributes.normal?.values;
    assert.ok(positions && normals && indices && boundingSphere);
    const count = positions.length / 3;
    assert.ok(count > 0 && count < 65536);
    assert.equal(normals.length, positions.length);
    assert.equal(attributes.color?.values.length, count * 4);
    assert.ok(Array.from(positions).every(Number.isFinite));
    assert.ok(Array.from(normals).every(Number.isFinite));
    assert.equal(indices.length % 3, 0);
    assert.ok(indices.every((index: number): boolean => index < count));
  }
});

test("叶轮以轮毂为中心完整旋转，三支叶片的最低点始终高于平台", (): void => {
  const vertices = createRotor().attributes.position?.values;
  assert.ok(vertices);
  const tips = new Set<number>();
  let radius = 0;
  for (let i = 0; i < vertices.length; i += 3) {
    const r = Math.hypot(vertices[i], vertices[i + 2]);
    radius = Math.max(radius, r);
    if (r > 41) tips.add(Math.round(Math.atan2(vertices[i], vertices[i + 2]) / (Math.PI * 2 / 3)));
  }
  assert.deepEqual(tips, new Set([-1, 0, 1]));
  assert.ok(radius > 41.8 && radius < 42);
  assert.ok(55.98 - radius > 8.18);
});
