import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { createFlowPath } from "../src/shared/threejs/effects/flowPath.ts";

test("流光在两条路径间插值，暂停时只响应拆解进度，淡出后结束重绘", (): void => {
  const start = [new Vector3(), new Vector3(2, 0, 0), new Vector3(4, 0, 0)];
  const end = start.map((v: Vector3): Vector3 => v.clone().addScalar(2));
  const flow = createFlowPath(start, end);
  const { geometry, material } = flow.mesh;
  assert.notEqual(geometry.attributes.destination.getX(0), geometry.attributes.position.getX(0));
  assert.equal(flow.update(0.1, true, true, false), true);
  const time: unknown = material.uniforms.uTime.value;
  assert.equal(flow.update(0.25, true, false, false, 0.72), false);
  assert.equal(material.uniforms.uTime.value, time);
  assert.equal(material.uniforms.uProgress.value, 0.72);
  assert.equal(flow.update(0.1, false, false, false), true);
  assert.equal(flow.update(0.25, false, false, false), false);
  assert.equal(flow.mesh.visible, false);
  assert.equal(flow.update(0, true, true, true), false);
  assert.equal(flow.mesh.visible, true);
  assert.equal(material.uniforms.uTime.value, time);
  flow.dispose();
});
