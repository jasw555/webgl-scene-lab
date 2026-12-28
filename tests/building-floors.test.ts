import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { change, initialState, type BuildingState } from "../src/pages/threejs/building-floors/state.ts";
import { floorPlan, levelHeight, towers, circuit } from "../src/pages/threejs/building-floors/plan.ts";
import { createStack, gap } from "../src/pages/threejs/building-floors/stack.ts";
import { surfaceMaterials } from "../src/pages/threejs/building-floors/materials.ts";
import { campusUniforms } from "../src/pages/threejs/building-floors/uniforms.ts";

test("三栋楼共 42 层，168 个房间的稳定标识互不冲突", (): void => {
  const ids = new Set<string>();
  assert.deepEqual(towers.map(({ n }): number => n), [20, 14, 8]);
  for (const tower of towers) {
    for (let i = 1; i <= tower.n; i++) {
      const { k, rooms } = floorPlan(tower, i);
      assert.equal(k === 0, i === 1);
      assert.equal(rooms.length, 4);
      for (const { id, name } of rooms) {
        assert.ok(name && id.startsWith(tower.id));
        ids.add(id);
      }
    }
    assert.throws(() => floorPlan(tower, 0), RangeError);
    assert.throws(() => floorPlan(tower, tower.n + 1), RangeError);
  }
  assert.equal(ids.size, 168);
});

test("跨楼栋限制高度，首末层不越界，楼层与房间的选择互相独立", (): void => {
  let state = change(initialState(false), { type: "pick", index: 0 });
  assert.equal(state.mode, "stack");
  state = change(state, { type: "pick", index: 19 });
  assert.equal(state.level, 20);
  assert.ok(state.popup);
  assert.equal(change(state, { type: "level", level: 21 }), state);
  state = change(state, { type: "tower", index: 2 });
  assert.equal(state.level, 8);
  assert.equal(state.popup, false);
  state = change(state, { type: "level", level: 1 });
  assert.equal(change(state, { type: "level", level: 0 }), state);
  state = change(state, { type: "mode", mode: "floor" });
  state = change(state, { type: "pick", index: 0 });
  assert.equal(state.room, 0);
  assert.equal(change(state, { type: "pick", index: null }).room, null);
  state = change(state, { type: "escape" });
  assert.equal(state.mode, "floor");
  assert.equal(state.popup, false);
  state = change(state, { type: "escape" });
  assert.equal(state.mode, "stack");
  assert.equal(change(state, { type: "escape" }).mode, "campus");
});

test("灯带按房间独立记忆，切层收起详情，复位清除全部临时状态", (): void => {
  let state: BuildingState = change(initialState(true), { type: "mode", mode: "floor" });
  const off = (): void => {
    state = change(state, { type: "pick", index: 0 });
    state = change(state, { type: "light" });
  };
  off();
  const old = state;
  state = change(state, { type: "level", level: 13 });
  assert.equal(state.room, null);
  off();
  state = change(state, { type: "tower", index: 1 });
  off();
  assert.deepEqual([...state.lightsOff], ["A1201", "A1301", "B1301"]);
  assert.deepEqual([...old.lightsOff], ["A1201"]);
  state = change(state, { type: "tower", index: 0 });
  off();
  assert.deepEqual([...state.lightsOff], ["A1201", "B1301"]);
  state = change(state, { type: "toggle", key: "orbit" });
  assert.ok(state.running && state.orbit);
  state = change(state, { type: "interrupt" });
  assert.equal(state.orbit, false);
  assert.deepEqual(change(state, { type: "reset", reduced: true }), initialState(true, state.revision + 1));
});

test("真实楼板反复拆合不漂移，途中切层能收回上一层且可按原楼层拾取", (): void => {
  const u = campusUniforms(new T.Texture(), new T.Texture());
  const materials = surfaceMaterials(u.city.value, u);
  for (let index = 0; index < towers.length; index++) {
    const { floors, scene, update } = createStack(index, materials);
    assert.equal(floors.length, towers[index].n);
    for (let i = 0; i < 10; i++) {
      update(.37, 3, .05, false);
      update(1, 5, .05, false);
      assert.ok(floors[2].root.position.x < 0 && floors[4].root.position.x < 0);
      update(0, 1, .05, true);
      floors.forEach(({ root }, j: number): void => {
        assert.equal(root.position.distanceTo(new T.Vector3(0, j * levelHeight, 0)), 0);
      });
    }
    assert.equal(update(1, 3, 0, true), false);
    assert.equal(floors.filter(({ rim }): boolean => rim.visible).length, 1);
    assert.equal(floors[2].root.position.y, 2 * (levelHeight + gap));
    assert.ok(floors[2].root.position.x < 0);
    assert.equal(floors[4].root.position.x, 0);
    scene.updateMatrixWorld(true);
    const point = floors[2].anchor.getWorldPosition(new T.Vector3());
    const ray = new T.Raycaster(point.clone().add(new T.Vector3(0, 0, 120)), new T.Vector3(0, 0, -1));
    const hits = ray.intersectObjects(floors.map(({ proxy }): T.Mesh => proxy), false);
    assert.equal(hits[0]?.object, floors[2].proxy);
  }
});

test("两条环路跨越接缝时位置和方向连续", (): void => {
  for (const lane of [-2.5, 2.5]) {
    const path = circuit(84, 54, 14, lane);
    const [x, z, angle] = path.at(0);
    const [x1, z1, angle1] = path.at(path.length - .001);
    assert.ok(Math.hypot(x - x1, z - z1) < .002);
    assert.ok(Math.cos(angle1 - angle) > .99999);
    assert.deepEqual(path.at(0), path.at(path.length));
  }
});
