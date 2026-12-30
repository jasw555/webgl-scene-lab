import assert from "node:assert/strict";
import { test } from "node:test";
import { Quaternion, Vector3 } from "three";
import { CLIP, constrainHand, createStrap, LINK, PIN, REST, yawError } from "../src/pages/threejs/lanyard/motion.ts";

test("工牌拖动目标不会超过三节挂绳与卡扣的总长度，向上移动时允许松弛", (): void => {
  const pin = new Vector3(0, PIN, 0);
  const rest = new Vector3(0, REST, 0);
  constrainHand(rest);
  assert.ok(Math.abs(rest.y - REST) < 1e-9);
  const lifted = new Vector3(.4, .2, .3);
  constrainHand(lifted);
  assert.ok(lifted.distanceTo(new Vector3(.4, .2, .3)) < 1e-9);
  const thrown = new Vector3(22, -40, 3);
  constrainHand(thrown);
  assert.ok(Math.abs(thrown.distanceTo(pin) - (3 * LINK + CLIP)) < 1e-9);
});

test("工牌翻面按最短角度归位，经过正负半周接缝时不会绕完整圈", (): void => {
  const yaw = new Vector3(0, 1, 0);
  const q = new Quaternion();
  assert.equal(yawError(q, false), 0);
  assert.equal(yawError(q, true), Math.PI);
  q.setFromAxisAngle(yaw, -Math.PI + .04);
  assert.ok(Math.abs(yawError(q, true) + .04) < 1e-6);
  q.setFromAxisAngle(yaw, Math.PI - .04);
  assert.ok(Math.abs(yawError(q, true) - .04) < 1e-6);
});

test("挂绳弯曲后织带两端仍对准挂点与金属扣，运动不重建顶点缓冲", (): void => {
  const strap = createStrap();
  const points = strap.curve.points;
  points[0].set(0, PIN, 0);
  points[1].set(.1, PIN - LINK, 0);
  points[2].set(.7, PIN - LINK * 1.5, .1);
  points[3].set(1.3, PIN - LINK * 2, .3);
  const position = strap.geometry.attributes.position;
  const middle = (index: number): Vector3 => new Vector3().fromBufferAttribute(position, index)
    .lerp(new Vector3().fromBufferAttribute(position, index + 1), .5);
  strap.update();
  assert.equal(strap.geometry.attributes.position, position);
  assert.ok(middle(0).distanceTo(points[0]) < 1e-6);
  assert.ok(middle(position.count - 2).distanceTo(points[3]) < 1e-6);
  strap.geometry.dispose();
});
