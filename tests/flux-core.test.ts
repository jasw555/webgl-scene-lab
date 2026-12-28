import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { change, initialState, selection, nameOf, type State, type Target } from "../src/pages/threejs/flux-core/state.ts";
import { position, rackName, slotY, face, compute, gpuPosition } from "../src/pages/threejs/flux-core/model.ts";
import { createTargets } from "../src/pages/threejs/flux-core/targets.ts";
import { disposeScene } from "../src/shared/threejs/effects/disposeScene.ts";
import { createPipeFlow } from "../src/shared/threejs/effects/pipeFlow.ts";

test("下钻和返回保留机柜、托盘、加速芯片编号，重复点选进入下一级", (): void => {
  let s = initialState(true);
  const path: Target[] = [{ kind: "rack", index: 9 }, { kind: "slot", index: 7 }, { kind: "gpu", index: 5 }];
  for (const [level, target] of path.entries()) {
    s = change(s, { type: "pick", target });
    assert.equal(s.view, level);
    assert.ok(s.popup);
    assert.deepEqual(selection(s), target);
    s = change(s, { type: "pick", target });
    assert.equal(s.view, level + 1);
    assert.ok(!s.popup);
  }
  assert.equal(nameOf(s), "互连芯片");
  assert.deepEqual([rackName(s.rack), s.slot, s.gpu], ["B02", 7, 5]);
  for (const target of path.reverse()) {
    s = change(s, { type: "back" });
    assert.deepEqual(selection(s), target);
  }
  assert.equal(change(s, { type: "pick", target: { kind: "slot", index: 0 } }), s);
  assert.equal(change(s, { type: "pick", target: { kind: "rack", index: 32 } }), s);
});

test("射线逐个命中 32 个机柜、每柜十个槽位、托盘八个 GPU，收起后不可点穿", (): void => {
  const scene = new T.Scene();
  const targets = createTargets(scene);
  const ray = new T.Raycaster();
  function hit(origin: T.Vector3Tuple, direction: T.Vector3Tuple): Target | undefined {
    ray.set(new T.Vector3(...origin), new T.Vector3(...direction));
    const first = ray.intersectObjects<T.Mesh>(targets.pickable, false)[0];
    assert.ok(first);
    return targets.owner.get(first.object);
  }
  const state = initialState(true);
  for (let i = 0; i < 32; i++) {
    const [x, , z] = position(i);
    targets.update(state, 0, null);
    assert.deepEqual(hit([x, 8, z], [0, -1, 0]), { kind: "rack", index: i });
    targets.update({ ...state, rack: i, view: 1 }, 0, null);
    for (let slot = 0; slot < 10; slot++) {
      assert.deepEqual(hit([x, slotY(slot), z + face(i) * 2], [0, 0, -face(i)]), { kind: "slot", index: slot });
    }
  }
  for (const k of [.5, 1]) {
    targets.update({ ...state, view: 2, pull: 100 * k }, k, null);
    for (let i = 0; i < 8; i++) {
      const [x, , z] = gpuPosition(i);
      assert.deepEqual(hit([x, 6, z + k * 1.89], [0, -1, 0]), { kind: "gpu", index: i });
    }
  }
  targets.update({ ...state, view: 2, pull: 0 }, 0, null);
  assert.equal(hit([0, 8, 0], [0, -1, 0])?.kind, "lid");
  targets.update({ ...state, view: 3, peel: 0, part: 3 }, 0, null);
  assert.equal(hit([0, 8, 0], [0, -1, 0])?.index, 3);
  targets.update({ ...state, view: 3 }, 1, null);
  assert.equal(hit([0, 8, 0], [0, -1, 0])?.index, 0);
  assert.equal(hit([2.98, 8, 0], [0, -1, 0])?.index, 1);
  assert.equal(hit([3.45, 8, 3.45], [0, -1, 0])?.index, 2);
  targets.dispose();
  disposeScene(scene);
});

test("开合、关闭详情、换件和复位不会串到其他层级", (): void => {
  let s: State = { ...initialState(true), view: 3 };
  s = change(s, { type: "advance" });
  assert.equal(nameOf(s), "液冷盖板");
  s = change(s, { type: "inspect" });
  assert.equal(change(s, { type: "escape" }).view, 3);
  s = change(s, { type: "cycle", step: 1 });
  assert.equal(s.peel, 100);
  assert.equal(nameOf(s), "互连芯片");
  const reset = change(s, { type: "reset", reduced: true });
  assert.deepEqual(reset, { ...initialState(true), focus: s.focus + 1, revision: 1 });
  assert.notEqual(change(reset, { type: "reset", reduced: true }).focus, reset.focus);
});

test("巡航依次覆盖总览、冷通道、机柜、服务器、芯片和热场，手动接管后停止", (): void => {
  let s = change(initialState(false), { type: "toggle", key: "tour" });
  for (const mode of ["aisle", 1, 2, 3, 4, 0]) {
    s = change(s, { type: "next" });
    assert.equal(s.aisle ? "aisle" : s.view, mode);
    assert.ok(s.tour);
  }
  const paused = change(s, { type: "toggle", key: "running" });
  assert.equal(change(paused, { type: "next" }), paused);
  assert.ok(!change(s, { type: "manual" }).tour);
  assert.ok(!change(s, { type: "reduce" }).running);
});

test("同一机柜增大冷却流量会降温，增加负载会升温", (): void => {
  const frame = { ...initialState(true), t: 3 };
  const base = compute(frame);
  assert.equal(base.row.length, 32);
  assert.equal(base.active, base.row[frame.rack]);
  assert.ok(compute({ ...frame, flow: 220 }).active.junction < base.active.junction);
  assert.ok(compute({ ...frame, load: 100 }).active.junction > base.active.junction);
});

test("冷却回路按周期同步，场景销毁只释放一次共享几何", (): void => {
  const scene = new T.Scene();
  const { tube } = createPipeFlow(scene, [[[0, 0, 0], [4, 0, 0]]], { color: 0x33ffff, radius: .1, loops: 2, sides: 8 });
  assert.equal(tube.material.uniforms.interval.value, .5);
  const uv = tube.geometry.getAttribute("uv");
  assert.equal(uv.getX(uv.count - 1), 1);
  scene.add(new T.Mesh(tube.geometry, tube.material));
  let disposed = 0;
  tube.geometry.addEventListener("dispose", (): void => { disposed++; });
  disposeScene(scene);
  assert.equal(disposed, 1);
});
