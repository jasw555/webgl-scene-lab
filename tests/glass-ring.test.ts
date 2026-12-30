import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { makeTiles, stepTile } from "../src/pages/threejs/glass-ring/lattice.ts";

test("玻璃环方阵使用可重现的格点，各实例独立响应指针力", (): void => {
  const tiles = makeTiles();
  assert.equal(tiles.length, 25 * 15);
  assert.equal(new Set(tiles.map((tile): string => tile.origin.toArray().join(","))).size, tiles.length);
  assert.ok(tiles.every((tile): boolean => tile.size > 0 && tile.origin.z < -.5));
  const target = new Vector3(.2, -.1, .4);
  stepTile(tiles[0], target, 1 / 60);
  assert.ok(tiles[0].offset.dot(target) > 0);
  assert.equal(tiles[1].offset.length(), 0);
  assert.deepEqual(makeTiles()[0].origin, tiles[0].origin);
});

test("弹性方块在不同帧率下回弹轨迹一致，撤去指针力后稳定返回原位", (): void => {
  const [one, many] = makeTiles();
  const target = new Vector3(.2, -.3, .7);
  stepTile(one, target, .2);
  for (let i = 0; i < 12; i++) stepTile(many, target, 1 / 60);
  assert.ok(one.offset.distanceTo(many.offset) < 1e-10);
  assert.ok(one.velocity.distanceTo(many.velocity) < 1e-10);
  const rest = new Vector3();
  for (let i = 0; i < 120; i++) stepTile(many, rest, 1 / 60);
  assert.ok(many.offset.length() < 1e-6 && many.velocity.length() < 1e-6);
});
