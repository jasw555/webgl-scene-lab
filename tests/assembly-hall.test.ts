import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { Fabric } from "../src/shared/threejs/effects/fabric.ts";
import { disposeScene } from "../src/shared/threejs/effects/disposeScene.ts";
import { buildBody } from "../src/pages/threejs/assembly-hall/body.ts";
import { buildRobot } from "../src/pages/threejs/assembly-hall/robot.ts";
import { doorPivot } from "../src/pages/threejs/assembly-hall/fixtures.ts";
import { arms, command, solve, fore, upper, offset } from "../src/pages/threejs/assembly-hall/kinematics.ts";
import { cycle, fitment, grip, hinge, feedCenter, datum, pitch, period, transferStart, slotOf, carrierX } from "../src/pages/threejs/assembly-hall/cycle.ts";
import { change, initialState, showSteps, stationView } from "../src/pages/threejs/assembly-hall/state.ts";

test("机械臂工位 · 每 10 毫秒检查九台机械臂的可达性、连杆长度和节拍接缝", (): void => {
  assert.equal(new Set(arms.map((a): string => a.id)).size, 9);
  for (const a of arms) {
    let last: T.Vector3 | undefined;
    for (let i = 0; i <= period * 100; i++) {
      const c = cycle(i / 100);
      const cmd = command(a, c, fitment(c));
      const p = solve(cmd);
      const at = a.id + " @ " + c.time;
      assert.ok(Math.abs(p.shoulder.distanceTo(p.elbow) - upper) < 1e-6, at);
      assert.ok(Math.abs(p.elbow.distanceTo(p.wrist) - fore) < 1e-6, at);
      assert.ok(Math.abs(cmd.tip.distanceTo(p.wrist) - offset) < 1e-6, at);
      if (last) assert.ok(last.distanceTo(p.elbow) < .06, at);
      last = p.elbow;
    }
  }
});

test("机械臂工位 · 真实门板与腕部随节拍正向及逆向贴合，锁紧后门随滑橇离站", (): void => {
  const scene = new T.Scene(), fabric = new Fabric();
  const { shell, door } = buildBody(fabric, false);
  const arm = buildRobot(fabric, "D01", "door");
  const carrier = new T.Group();
  carrier.add(shell, door);
  shell.position.y = datum;
  scene.add(carrier, arm.root);
  for (const t of [0, 2.2, 2.6, 4.6, 6, 7.2, 9.9, 10, 11, 12.9, 13, 13.6, 14.7, 17.28, 20, 23.9, 12, 4.8, 2.2]) {
    const c = cycle(t), fit = fitment(c);
    carrier.position.x = -pitch + c.travel;
    doorPivot(door, fit.hinge, fit.yaw, carrier.position.x);
    arm.apply(command(arms[0], c, fit));
    scene.updateMatrixWorld();
    const center = door.localToWorld(grip.clone());
    const distance = arm.tool.getWorldPosition(new T.Vector3()).distanceTo(center);
    if (t <= 3) assert.ok(center.distanceTo(feedCenter) < 1e-6);
    if (t >= 2.2 && t < 13.7) {
      assert.ok(fit.suction && distance < 1e-6);
      assert.ok(door.quaternion.angleTo(arm.tool.quaternion) < 1e-6);
      // 从四个吸盘各自的法线投射到弧形门板，检查柔性吸盘唇边的贴合距离。
      for (const x of [-.32, .32]) for (const y of [-.171, .171]) {
        const ray = new T.Raycaster(arm.tool.localToWorld(new T.Vector3(x, y, .1)),
          new T.Vector3(0, 0, -1).applyQuaternion(arm.tool.quaternion));
        const hit = ray.intersectObject(door)[0];
        assert.ok(hit && Math.abs(hit.distance - .1) < .012, "吸盘与门板存在空隙 " + hit?.distance);
      }
    } else assert.ok(!fit.suction && distance > .05);
    if (t >= 13) {
      assert.equal(door.rotation.y, 0);
      assert.ok(door.position.distanceTo(hinge.clone().setY(hinge.y + datum)) < 1e-6);
    }
  }
  disposeScene(scene);
});

test("机械臂工位 · 举升台独立回落，喷涂分三道，双线移送只在末端轮换", (): void => {
  for (const t of [0, 1.5, 5.8, 9.3, 12]) assert.ok(Math.abs(cycle(t).chassis - cycle(t).lift - .58) < 1e-8);
  assert.equal(cycle(transferStart).lift, 0);
  assert.equal(cycle(transferStart).chassis, datum);
  assert.deepEqual(cycle(.6).bands, [0, 0, 0]);
  assert.deepEqual(cycle(5.7).bands, [1, 0, 0]);
  assert.deepEqual(cycle(10.9).bands, [1, 1, 0]);
  assert.deepEqual(cycle(16).bands, [1, 1, 1]);
  assert.equal(cycle(transferStart).travel, 0);
  assert.equal(cycle(period, 0).travel, pitch);
  assert.ok(Math.abs(cycle((transferStart + period) / 2).travel - pitch / 2) < 1e-6);
  for (const count of [4, 5]) for (let i = 0; i < count; i++) {
    for (let r = 0; r < count; r++) {
      const end = (r + 1) * period;
      const delta = carrierX(i, count, cycle(end)) - carrierX(i, count, cycle(end - .0001));
      assert.ok(Math.abs(delta + (slotOf(i, r + 1, count) === -2 ? pitch * count : 0)) < 1e-6);
    }
  }
});

test("机械臂工位 · 手动接管或定位退出巡航，拖动暂停，复位遵循减少动态效果", (): void => {
  const initial = initialState(true);
  assert.equal(initial.running, false);
  const tour = change(initial, { type: "toggle", key: "tour" });
  assert.equal(change(tour, { type: "next" }).view, 1);
  assert.ok(!change(tour, { type: "manual" }).tour);
  const pick = change(tour, { type: "pick", id: "D01" });
  assert.ok(pick.running && !pick.tour && showSteps(pick));
  const paused = change(pick, { type: "seek", value: 12.9 });
  assert.equal(paused.selected, "D01");
  assert.ok(!paused.running);
  const shot = change(paused, { type: "view", index: 3 });
  assert.equal(shot.time, 12.9);
  assert.equal(shot.selected, null);
  const reset = change(shot, { type: "reset", reduced: true });
  assert.deepEqual({ ...reset, focus: 0, seek: 0 }, initial);
});

test("机械臂工位 · 查看工位时，白车身和整车按实际工位切换镜头", (): void => {
  assert.deepEqual([-1, 0, 1].map((slot: number): number => stationView("V02", slot)), [3, 5, 6]);
  assert.deepEqual([-1, 0].map((slot: number): number => stationView("B02", slot)), [1, 2]);
  assert.deepEqual(arms.map((arm): number => stationView(arm.id)), [3, 1, 1, 2, 2, 5, 5, 6, 6]);
});
