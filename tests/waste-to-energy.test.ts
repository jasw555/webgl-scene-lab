import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { disposeScene } from "../src/shared/threejs/effects/disposeScene.ts";
import type { Model, Pose, State } from "../src/shared/threejs/lab/types.ts";
import { buildPlant } from "../src/pages/threejs/waste-to-energy/model.ts";
import {
  followPose, gas, grabPose, highHook, hopperX, overview, period, pitX, steam,
} from "../src/pages/threejs/waste-to-energy/process.ts";

test("垃圾焚烧 · 抓斗在坑内闭合，升起后横移，只在料斗上方放料", (): void => {
  assert.equal(grabPose(3.2).filled, false);
  assert.equal(grabPose(4.2).filled, true);
  assert.equal(grabPose(11.3).spread, 0);
  assert.ok(grabPose(12.5).loadY < 4.82);
  assert.equal(grabPose(12.8).filled, false);
  assert.deepEqual(grabPose(period), grabPose(0));
  for (let i = 0; i <= period * 100; i++) {
    const p = grabPose(i / 100);
    if (p.x > pitX + .001 && p.x < hopperX - .001) assert.equal(p.y, highHook);
    if (p.filled && p.loadY < p.y - 1) assert.ok(Math.abs(p.x - hopperX) < .001);
    assert.ok(p.spread >= 0 && p.spread <= 1);
  }
});

test("垃圾焚烧 · 两条跟拍路线覆盖各自的末端设备，循环接缝与倒带位置连续", (): void => {
  assert.deepEqual(followPose(0, false).slice(0, 3), steam[0]);
  assert.deepEqual(followPose(0, true).slice(0, 3), gas[0]);
  assert.ok(new T.Vector3(...gas[gas.length - 1]).distanceTo(new T.Vector3().fromArray(followPose(16, true))) < 1e-6);
  assert.ok(Math.abs(followPose(16, false)[0] - 8.4) < 1e-6);
  for (const route of [false, true]) {
    let previous = followPose(0, route);
    for (let i = 1; i <= period * 100; i++) {
      const pose = followPose(i / 100, route);
      assert.ok(pose.every(Number.isFinite));
      assert.ok(pose.every((n: number, j: number): boolean => Math.abs(n - previous[j]) < .2));
      previous = pose;
    }
    assert.deepEqual(previous, followPose(0, route));
  }
});

function focus(cam: T.PerspectiveCamera, pose: Pose): void {
  const [x, y, z, yaw, pitch, r, degrees] = pose;
  cam.position.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(new T.Vector3(x, y, z));
  cam.lookAt(x, y, z);
  const fit = T.MathUtils.clamp(1.18 / cam.aspect, 1, 1.96);
  cam.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(degrees / 2)) * fit));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

test("垃圾焚烧 · 横屏、竖屏全景均覆盖平台四角、起重桥及烟囱", (): void => {
  const cam = new T.PerspectiveCamera();
  for (const aspect of [.46, .6, 1, 1.33, 1.78, 2.34]) {
    cam.aspect = aspect;
    focus(cam, overview(aspect));
    for (const x of [-15, 15]) for (const z of [-6.36, 6.36]) {
      const ndc = new T.Vector3(x, -.96, z).project(cam);
      assert.ok(Math.max(Math.abs(ndc.x), Math.abs(ndc.y)) < 1, String([aspect, x, z, ndc.x, ndc.y]));
    }
    for (const point of [[-14, 8.7, 2.53], [12.87, 11.7, -2.95]]) {
      const ndc = new T.Vector3().fromArray(point).project(cam);
      assert.ok(Math.max(Math.abs(ndc.x), Math.abs(ndc.y)) < 1, String([aspect, ...point, ndc.x, ndc.y]));
    }
  }
});

// 仅替代设备铭牌的二维绘字环境，其余网格、管线、投影及拾取均用真实 Three.js 对象。
function createPlant(scene: T.Scene, cam: T.PerspectiveCamera): Model {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  const context = {
    measureText: (): { width: number } => ({ width: 400 }),
    scale: (): void => {}, fillText: (): void => {},
  };
  const document = { createElement: (): object => ({ getContext: (): object => context }) };
  Object.defineProperty(globalThis, "document", { configurable: true, value: document });
  try {
    return buildPlant(scene, cam);
  } finally {
    if (original) Object.defineProperty(globalThis, "document", original);
    else Reflect.deleteProperty(globalThis, "document");
  }
}

test("垃圾焚烧 · 八段设备可独立命中，烟气跟拍与停播切换后能恢复遮挡、释放资源", (): void => {
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(40, 1.5);
  const plant = createPlant(scene, cam);
  const state: State = { t: 6, paused: true, selected: null, view: 0, values: { casing: 0, flow: 1 } };
  plant.frame(state, 0);
  scene.updateMatrixWorld();
  assert.equal(plant.targets.length, 8);
  const pickable: T.Mesh[] = [];
  for (const target of plant.targets) {
    target.objects?.[0].traverseVisible((node: T.Object3D): void => { if (node instanceof T.Mesh) pickable.push(node); });
  }
  const ray = new T.Raycaster();
  for (const target of plant.targets) {
    assert.ok(target.pose);
    focus(cam, target.pose(state));
    const at = typeof target.at === "function" ? target.at() : target.at;
    const anchor = new T.Vector3(...at).project(cam);
    ray.setFromCamera(new T.Vector2(anchor.x, anchor.y), cam);
    const first = ray.intersectObjects(pickable, false)[0];
    assert.ok(first && target.objects?.[0].getObjectById(first.object.id), target.name);
  }
  const tubes = scene.children.filter((item: T.Object3D): item is T.Mesh<T.BufferGeometry, T.ShaderMaterial> =>
    item instanceof T.Mesh && item.material instanceof T.ShaderMaterial && !!item.material.uniforms.distanceTravelled);
  assert.equal(tubes.length, 3);
  plant.frame({ ...state, view: 4 }, 0);
  const active = tubes.filter((tube): boolean => tube.material.uniforms.accent.value === 1);
  assert.equal(active.length, 1);
  assert.equal(active[0].material.depthTest, false);
  plant.frame({ ...state, view: 4, values: { flow: 0, casing: 1 } }, 0);
  assert.ok(tubes.every((tube): boolean => tube.material.depthTest && !tube.material.uniforms.flow.value));
  let releases = 0;
  for (const tube of tubes) tube.geometry.addEventListener("dispose", (): void => { releases++; });
  disposeScene(scene);
  assert.equal(releases, tubes.length);
});
