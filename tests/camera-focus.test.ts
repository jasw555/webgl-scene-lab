import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { createCameraFocus } from "../src/shared/threejs/effects/cameraFocus.ts";

test("跨越方位角边界时走短弧，结束后精确落在发起时指定的终点", (): void => {
  const position = new Vector3(1, 0, -10);
  const target = new Vector3();
  const focus = createCameraFocus(position, target);
  const destination = new Vector3(-1, 0, -10);
  focus.moveTo(destination, target, 2);
  destination.setScalar(0);
  focus.update(1);
  assert.ok(position.distanceTo(new Vector3(0, 0, -Math.sqrt(101))) < 1e-10);
  focus.update(1.5);
  assert.deepEqual(position.toArray(), [-1, 0, -10]);
});

test("相机从目标一侧绕到另一侧，半径随移动的注视点平滑变化", (): void => {
  const position = new Vector3(0, 0, 4);
  const target = new Vector3();
  const focus = createCameraFocus(position, target);
  focus.moveTo(new Vector3(16, 0, -8), new Vector3(16, 0, 0), 1);
  for (const x of [2.5, 8, 13.5, 16]) {
    focus.update(0.25);
    assert.equal(target.x, x);
    assert.ok(Math.abs(position.distanceTo(target) - (4 + x / 4)) < 1e-10);
  }
  assert.deepEqual(position.toArray(), [16, 0, -8]);
});

test("中途切换从当前视角出发，取消后允许用户接管镜头", (): void => {
  const position = new Vector3(0, 0, 4);
  const target = new Vector3();
  const focus = createCameraFocus(position, target);
  focus.moveTo(new Vector3(8, 0, 4), new Vector3(8, 0, 0), 2);
  focus.update(1);
  const current = position.clone();
  focus.moveTo(new Vector3(0, 4, 0), new Vector3(), 1);
  assert.deepEqual(position, current);
  assert.equal(target.x, 4);
  focus.update(0.5);
  assert.ok(position.distanceTo(new Vector3(2, Math.SQRT2 * 2, Math.SQRT2 * 2)) < 1e-10);
  assert.equal(target.x, 2);
  focus.cancel();
  position.set(1, 2, 3);
  target.set(3, 2, 1);
  focus.update(1);
  assert.deepEqual(position.toArray(), [1, 2, 3]);
  assert.deepEqual(target.toArray(), [3, 2, 1]);
});

test("非正时长立即定位并终止旧动画", (): void => {
  const position = new Vector3(0, 0, 4);
  const target = new Vector3();
  const focus = createCameraFocus(position, target);
  for (const duration of [0, -1]) {
    focus.moveTo(new Vector3(0, 0, 10), new Vector3(), 1);
    focus.update(0.2);
    focus.moveTo(new Vector3(4, 5, 6), new Vector3(1, 2, 3), duration);
    assert.deepEqual(position.toArray(), [4, 5, 6]);
    focus.update(2);
    assert.deepEqual(position.toArray(), [4, 5, 6]);
    assert.deepEqual(target.toArray(), [1, 2, 3]);
  }
});
