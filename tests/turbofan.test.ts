import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { disposeScene } from "../src/shared/threejs/effects/disposeScene.ts";
import { advance, cycle, motion } from "../src/pages/threejs/turbofan/cycle.ts";
import { offsets } from "../src/pages/threejs/turbofan/engine.ts";
import { buildModel } from "../src/pages/threejs/turbofan/model.ts";
import { change, initialState, type State } from "../src/pages/threejs/turbofan/state.ts";

test("涡扇发动机 · 油门限幅、双轴独立转速和六个测温截面", (): void => {
  const idle = cycle(0), full = cycle(100), p = motion();
  assert.deepEqual(cycle(-1), idle);
  assert.deepEqual(cycle(125), full);
  assert.deepEqual([full.lp, full.hp], [3200, 13400]);
  for (const throttle of [0, 25, 50, 75, 100]) {
    const m = cycle(throttle);
    assert.ok(m.lp > 0 && m.hp > m.lp);
    assert.equal(m.temps.length, 6);
    const [intake, fan, compressor, burner, turbine, exhaust] = m.temps;
    assert.ok(intake < fan && fan < compressor && compressor < burner);
    assert.ok(burner > turbine && turbine > exhaust && exhaust > intake);
    assert.ok(Math.abs(intake - 14.85) < 1e-8);
  }
  assert.ok(full.temps[3] > idle.temps[3]);
  advance(p, idle, .1);
  const before = { ...p };
  advance(p, full, 0);
  assert.deepEqual(p, before);
  advance(p, full, .1);
  assert.ok(p.flow > before.flow && p.high > p.low && p.low > before.low);
  assert.ok(Math.abs((p.high - before.high) / (p.low - before.low) - full.hp / full.lp) < 1e-8);
});

test("涡扇发动机 · 暂停锁定巡航镜头，选择内部部件自动剖切，复位尊重减少动态效果", (): void => {
  const initial = initialState(true);
  assert.ok(!initial.running);
  const tour = change(initial, { type: "tour" });
  assert.equal(change(tour, { type: "next" }).view, 0);
  assert.ok(!change(tour, { type: "manual" }).tour);
  const paused = change(tour, { type: "pause" });
  assert.ok(!paused.running);
  assert.deepEqual(change(paused, { type: "next" }), paused);
  const whole = change(paused, { type: "layout", value: 0 });
  const picked = change(whole, { type: "pick", id: 3 });
  assert.deepEqual([picked.layout, picked.view, picked.selected], [1, 3, 3]);
  const only = change(picked, { type: "only" });
  const shot = change(only, { type: "view", id: 5 });
  assert.ok(only.only && !shot.only && shot.selected === null && shot.view === 5);
  const probe = change(shot, { type: "probe", value: 4 });
  assert.equal(probe.probe, 4);
  assert.deepEqual(change(probe, { type: "reset", reduced: true }),
    { ...initial, focus: probe.focus + 1, revision: probe.revision + 1 });
});

test("涡扇发动机 · 六段反复拆合无漂移，闭合、剖切和仅看模式按可见实体拾取", (): void => {
  const scene = new T.Scene(), model = buildModel(scene, false);
  const state = initialState(false), m = cycle(state.throttle), p = motion();
  const update = (s: State, gap: number): void => {
    model.update(s, m, p, gap);
    scene.updateMatrixWorld(true);
  };
  const centers = [2.64, 1.62, .24, -1.16, -2.55, -3.58];
  const hit = (z: number): T.Intersection<T.Mesh> => {
    const ray = new T.Raycaster(new T.Vector3(5, .137, z), new T.Vector3(-1, 0, 0));
    const first = ray.intersectObjects<T.Mesh>(model.pickable, false)[0];
    assert.ok(first, "未命中轴向截面 " + z);
    return first;
  };
  const positions = (): T.Vector3[] => model.anchors.map((a: T.Group): T.Vector3 => a.getWorldPosition(new T.Vector3()));
  const geometry = model.meshes[0][0].geometry;
  let disposed = 0;
  geometry.addEventListener("dispose", (): void => { disposed++; });
  try {
    update(change(state, { type: "layout", value: 0 }), 0);
    const base = positions(), closed = centers.map(hit);
    assert.equal(base.length, 6);
    update(state, 0);
    for (const [id, shell] of closed.entries()) {
      assert.equal(model.owner.get(shell.object), id);
      assert.ok(!model.pickable.includes(shell.object));
      assert.ok(hit(centers[id]).distance > shell.distance);
    }
    for (const gap of [1, .37, 0, .48, 1, .65, 0]) {
      update(change(state, { type: "spread", value: gap * 100 }), gap);
      for (const [id, point] of positions().entries()) {
        const target = base[id].clone().add(new T.Vector3(0, 0, offsets[id] * gap));
        assert.ok(point.distanceTo(target) < 1e-8);
      }
    }
    assert.deepEqual(positions(), base);
    for (const [id, z] of centers.entries()) {
      update(change(change(state, { type: "pick", id }), { type: "only" }), 0);
      assert.ok(model.pickable.every((mesh: T.Mesh): boolean => model.owner.get(mesh) === id));
      assert.equal(model.owner.get(hit(z).object), id);
    }
    update(state, 0);
    assert.equal(new Set(model.pickable.map((mesh: T.Mesh): number | undefined => model.owner.get(mesh))).size, 6);
  } finally {
    disposeScene(scene);
  }
  assert.equal(disposed, 1);
});
