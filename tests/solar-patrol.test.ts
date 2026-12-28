import assert from "node:assert/strict";
import test from "node:test";
import { Group, Mesh, MeshStandardMaterial, Raycaster, Scene, SphereGeometry, Vector3 } from "three";
import { anomalies, arrivalAtUv, duration, flightAt, panels, PANEL_Y, ROW_GAP, ROWS, type Panel } from "../src/pages/threejs/solar-patrol/mission.ts";
import { developed, DEVELOP_TIME } from "../src/pages/threejs/solar-patrol/scan.ts";
import { advance, change, initialState } from "../src/pages/threejs/solar-patrol/state.ts";
import { temperatureAt } from "../src/pages/threejs/solar-patrol/thermal.ts";
import { createTargets } from "../src/pages/threejs/solar-patrol/targets.ts";

test("巡航沿六排往返，转弯平滑且在末端停稳", (): void => {
  const start = flightAt(0), end = flightAt(duration);
  assert.ok(Math.abs(start.x - end.x) < 1e-10);
  assert.equal(end.z, -ROW_GAP * (ROWS - 1));
  assert.equal(end.speed, 0);
  for (let i = 0; i < duration * 100; i++) {
    const a = flightAt(i / 100), b = flightAt((i + 1) / 100);
    assert.ok(Math.hypot(b.x - a.x, b.z - a.z) <= .014501);
    assert.ok(Math.cos(b.yaw - a.yaw) > .9999);
  }
});

test("96 块组件各有唯一编号，红外峰值、首次显影和七处热斑时序一致", (): void => {
  assert.equal(new Set(panels.map((p: Panel): string => p.id)).size, 96);
  assert.deepEqual(anomalies.map((p: Panel): string => p.id), ["A-04", "B-10", "C-14", "D-08", "E-08", "F-14", "F-05"]);
  for (const p of panels) {
    assert.ok(p.contact < p.peakContact && p.peakContact < duration);
    assert.equal(p.peakContact, arrivalAtUv(p, p.u, p.v));
    assert.equal(p.peak, temperatureAt(p, p.u, p.v));
    assert.equal(p.hot, p.peak > 60);
    assert.equal(flightAt(p.peakContact).row, p.row);
  }
  assert.equal(developed(-.1), 0);
  assert.equal(developed(DEVELOP_TIME / 2), .5);
  assert.equal(developed(DEVELOP_TIME), 1);
});

test("热斑定位暂停在波前，回放从接触前开始，片段结束后可继续巡航并倒拖", (): void => {
  const clock = { time: 0, until: duration };
  for (const p of anomalies) {
    const start = initialState(true);
    const jump = change(start, { type: "jump", index: p.index });
    advance(clock, jump, start, .1);
    assert.equal(clock.time, p.peakContact);
    assert.equal(jump.running, false);
    const replay = change(jump, { type: "replay", index: p.index });
    advance(clock, replay, jump, .1);
    assert.ok(clock.time < p.contact);
    let done = false;
    for (let i = 0; i < 50 && !done; i++) done = advance(clock, replay, replay, .1);
    assert.ok(done && clock.time === replay.seek.until && clock.time > p.peakContact);
    const paused = change(replay, { type: "pause" });
    advance(clock, change(paused, { type: "play" }), paused, .1);
    assert.ok(clock.time > replay.seek.until && clock.until === duration);
    advance(clock, change(paused, { type: "scrub", time: -1 }), paused, .1);
    assert.equal(clock.time, 0);
  }
});

test("跟拍可被拖动接管，选择组件停机，复位还原显示与时间", (): void => {
  const start = initialState(false);
  const drone = change(start, { type: "select", id: "aircraft" });
  const manual = change(drone, { type: "manual" });
  assert.ok(manual.running && manual.selected === "aircraft");
  const focus = change(manual, { type: "select", id: 0 });
  assert.equal(focus.running, false);
  assert.equal(change(focus, { type: "select", id: null }).view, "manual");
  assert.equal(change(focus, { type: "select", id: 96 }), focus);
  assert.deepEqual(change(change(focus, { type: "thermal" }), { type: "reset", reduced: true }), initialState(true));
});

test("实际射线逐块拾取倾斜组件，机身高亮可恢复且不污染共享材质", (): void => {
  const scene = new Scene(), drone = new Group(), material = new MeshStandardMaterial();
  const body = new Mesh(new SphereGeometry(), material);
  drone.add(body);
  drone.position.set(0, 8, 0);
  drone.updateMatrixWorld();
  const targets = createTargets(scene, drone);
  for (const p of panels) {
    const ray = new Raycaster(new Vector3(p.x, PANEL_Y + 2, p.z), new Vector3(0, -1, 0));
    const hit = ray.intersectObjects(targets.pickable, false)[0];
    assert.equal(targets.owner.get(hit.object), p.index);
  }
  targets.mark("aircraft", null);
  assert.notEqual(body.material, material);
  targets.mark(0, null);
  assert.equal(body.material, material);
  targets.dispose();
  assert.equal(scene.children.length, 0);
  body.geometry.dispose();
  material.dispose();
});
