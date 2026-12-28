import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { createPipeFlow } from "../src/shared/threejs/effects/pipeFlow.ts";
import { Fabric } from "../src/shared/threejs/effects/fabric.ts";
import { branchLayout, trunkPath } from "../src/pages/threejs/subterra/layout.ts";
import { branches, types, offsetOf, zOf, sample, type Frame } from "../src/pages/threejs/subterra/network.ts";
import { change, initialState, type State } from "../src/pages/threejs/subterra/state.ts";
import { pipeGallery } from "../src/pages/threejs/subterra/pipes.ts";
import { createTargets } from "../src/pages/threejs/subterra/targets.ts";
import { tracePoints } from "../src/pages/threejs/subterra/trace.ts";

test("三层环管闭合，12 个分区的接户管、阀门、立管按供回方向连续", (): void => {
  for (const [k, [, , , y]] of types.entries()) {
    const trunk = trunkPath(k);
    assert.deepEqual(trunk[0], trunk.at(-1));
    assert.equal(trunk[1][0] > trunk[0][0], k !== 2);
    for (const [zone, [cx]] of branches.entries()) {
      const junction = [cx + offsetOf(k), y, zOf(k)];
      const { main, laterals, shafts } = branchLayout(k, zone);
      for (const line of main) assert.deepEqual(k === 2 ? line.at(-1) : line[0], junction);
      for (const arm of laterals) {
        const connection = k === 2 ? arm.at(-1) : arm[0];
        assert.equal(connection?.[0], junction[0]);
        assert.equal(connection?.[1], y);
      }
      for (const lift of [0, 3.4, 12]) {
        const points = tracePoints(k, zone, lift);
        if (k === 2) points.reverse();
        assert.deepEqual(points[0].toArray(), junction);
        assert.deepEqual(points.at(-1)?.toArray(), [shafts[0].x, lift - .73, shafts[0].z]);
        for (let i = 1; i < points.length; i++) assert.ok(points[i].distanceTo(points[i - 1]) < .701);
      }
    }
  }
});

test("流光按距离取样，长短管速度一致，独立切换流向显示", (): void => {
  const style = { color: 0x19c5ff, radius: .3, interval: 4, sides: 8 };
  for (const length of [5, 19]) {
    const flow = createPipeFlow(new T.Group(), [[[0, 0, 0], [length, 0, 0]]], style);
    const uv = flow.tube.geometry.getAttribute("uv");
    assert.equal(uv.getX(uv.count - 1), length);
    flow.seek(9.25, 1.8, true, true);
    const u = flow.tube.material.uniforms;
    assert.equal(u.distanceTravelled.value, 1.25);
    assert.equal(u.accent.value, 1);
    flow.seek(9.25, 1, false);
    assert.equal(u.flow.value, 0);
    assert.equal(u.accent.value, 0);
    flow.tube.geometry.dispose();
    flow.tube.material.dispose();
  }
});

test("切换追踪系统与分区后只保留当前高亮，射线不命中已隐藏图层", (): void => {
  const scene = new T.Scene();
  const gallery = pipeGallery({ scene, fabric: new Fabric(), pixels: { value: 720 } });
  const targets = createTargets(new T.Group(), new T.Group(), new T.Group(), gallery);
  function update(s: State): void {
    const frame: Frame = { ...s, t: 3 };
    gallery.update(frame, sample(frame), s.lift, null);
    targets.refresh(s);
    scene.updateMatrixWorld();
  }
  for (let id = 0; id < 12; id++) {
    const state = change(initialState(false), { type: "pick", id });
    update(state);
    const { selected: k, zone } = state;
    const x = branches[zone][0] + offsetOf(k);
    // 科创东区的雨水支路贴着池壁绕行。
    const crossing = id === 11 ? 26.76 : x;
    const ray = new T.Raycaster(new T.Vector3(crossing, 6, 2.1), new T.Vector3(0, -1, 0));
    const hit = ray.intersectObjects<T.Mesh>(targets.pickable, false)[0];
    assert.ok(hit, `应命中支路 ${id}`);
    assert.equal(targets.owner.get(hit.object), id);
    const trunkRay = new T.Raycaster(new T.Vector3(x + 1.26, 6, zOf(k)), new T.Vector3(0, -1, 0));
    const trunk = trunkRay.intersectObjects<T.Mesh>(targets.pickable, false)[0];
    const main = targets.owner.get(trunk.object);
    assert.ok(main !== undefined);
    assert.equal(targets.resolveHit?.(main, trunk), id);
    for (const [i, layer] of gallery.mains.entries()) {
      assert.equal(layer.parent.visible, i === k);
      if (i !== k) continue;
      for (const [j, pair] of layer.parts.entries()) for (const flow of pair) {
        assert.equal(flow.tube.material.uniforms.accent.value, Number(j === zone));
      }
    }
  }
  update(initialState(true));
  assert.ok(gallery.mains.every((layer): boolean => layer.parent.visible));
  targets.dispose();
});

test("给水需求改变泵组数量，雨强改变蓄水位，四条支路的分配权重之和为一", (): void => {
  const frame: Frame = { ...initialState(true), t: 0 };
  const low = sample({ ...frame, demand: 30, rain: 0 });
  const high = sample({ ...frame, demand: 150, rain: 100 });
  assert.equal(low.pump, 1);
  assert.equal(high.pump, 3);
  assert.ok(high.storage > low.storage && high.storage <= 1);
  assert.ok(Math.abs(high.ratios.reduce((a: number, b: number): number => a + b, 0) - 1) < 1e-10);
});

test("巡航覆盖五个视角，暂停不推进，手动接管退出巡航，关闭弹窗保留机位", (): void => {
  let s = change(initialState(true), { type: "toggle", key: "tour" });
  for (const view of [1, 2, 3, 4, 0]) {
    s = change(s, { type: "next" });
    assert.equal(s.view, view);
  }
  const paused = change(s, { type: "toggle", key: "running" });
  assert.equal(change(paused, { type: "next" }), paused);
  assert.equal(change(s, { type: "manual" }).tour, false);
  const selected = change(s, { type: "pick", id: 11 });
  assert.equal(selected.tour, false);
  const closed = change(selected, { type: "escape" });
  assert.ok(!closed.popup && closed.focus === selected.focus);
  assert.equal(change(closed, { type: "escape" }).view, 0);
  assert.deepEqual(change(selected, { type: "reset", reduced: true }), { ...initialState(true, 1), focus: selected.focus + 1 });
});

test("总览手动旋转后连续复位，每次都重新请求初始镜头", (): void => {
  let state = initialState(true);
  for (let i = 0; i < 2; i++) {
    const manual = change(state, { type: "manual" });
    state = change(manual, { type: "reset", reduced: true });
    assert.notEqual(state.focus, manual.focus);
    assert.equal(state.view, 0);
    assert.equal(state.running, false);
  }
});
