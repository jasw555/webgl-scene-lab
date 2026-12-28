import assert from "node:assert/strict";
import { test } from "node:test";
import { Object3D, Vector3 } from "three";
import { createExplodedView } from "../src/shared/threejs/effects/explodedView.ts";

test("多个部件按各自的初始位置与偏移量同步拆合", (): void => {
  const first = new Object3D();
  const second = new Object3D();
  first.position.set(1, 2, 3);
  second.position.set(-1, 0, 2);
  const view = createExplodedView([
    { object: first, offset: new Vector3(4, -2, 0) },
    { object: second, offset: new Vector3(0, 1, -4) },
  ]);
  view.setProgress(0.5);
  assert.deepEqual(first.position.toArray(), [3, 1, 3]);
  assert.deepEqual(second.position.toArray(), [-1, 0.5, 0]);
  view.setProgress(1);
  assert.deepEqual(first.position.toArray(), [5, 0, 3]);
  assert.deepEqual(second.position.toArray(), [-1, 1, -2]);
  view.setProgress(0);
  assert.deepEqual(first.position.toArray(), [1, 2, 3]);
  assert.deepEqual(second.position.toArray(), [-1, 0, 2]);
});

test("反复拆合与中途复位不会累积位置偏差", (): void => {
  const object = new Object3D();
  const base = object.position.set(0.1, -0.2, 0.3).clone();
  const offset = new Vector3(1.7, -0.8, 3.1);
  const view = createExplodedView([{ object, offset }]);
  for (let index = 0; index < 100; index += 1) {
    view.setProgress(1);
    view.setProgress(0.37);
    view.setProgress(0);
  }
  assert.deepEqual(object.position, base);
  view.setProgress(0.37);
  assert.deepEqual(object.position, base.clone().addScaledVector(offset, 0.37));
  view.reset();
  assert.deepEqual(object.position, base);
});

test("拆解使用父对象局部坐标并服从父级旋转和缩放", (): void => {
  const parent = new Object3D();
  parent.position.set(10, 0, 0);
  parent.rotation.z = Math.PI / 2;
  parent.scale.setScalar(2);
  const object = new Object3D();
  parent.add(object);
  object.position.x = 1;
  const view = createExplodedView([{ object, offset: new Vector3(2, 0, 0) }]);
  view.setProgress(0.5);
  assert.deepEqual(object.position.toArray(), [2, 0, 0]);
  assert.ok(object.getWorldPosition(new Vector3()).distanceTo(new Vector3(10, 4, 0)) < 1e-10);
});

test("进度限制在零到一之间，无效进度回到初始位置", (): void => {
  const object = new Object3D();
  const view = createExplodedView([{ object, offset: new Vector3(2, 0, 0) }]);
  view.setProgress(1.2);
  assert.equal(object.position.x, 2);
  view.setProgress(-0.1);
  assert.equal(object.position.x, 0);
  view.setProgress(Number.NaN);
  assert.equal(object.position.x, 0);
});
