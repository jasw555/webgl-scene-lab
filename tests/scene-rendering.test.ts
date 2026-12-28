import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { Fabric } from "../src/shared/threejs/effects/fabric.ts";
import { disposeScene } from "../src/shared/threejs/effects/disposeScene.ts";
import { create, sample } from "../src/pages/threejs/refinery/scene.js";

test("机场塔台等自定义实例省略旋转时保留有限的单位旋转矩阵", (): void => {
  const scene = new T.Scene();
  const parts = new Fabric().batch(scene);
  const point = new T.Vector2(12, 56);
  parts.custom(new T.LatheGeometry([new T.Vector2(8, 0), point]), -231, 0, -184, 1, 1, 1, 0xb7c7ce);
  const [tower] = parts.flush();
  const matrix = new T.Matrix4();
  tower.getMatrixAt(0, matrix);
  assert.deepEqual(matrix.elements, new T.Matrix4().makeTranslation(-231, 0, -184).elements);
  disposeScene(scene);
});

test("分馏塔开关严格按布尔值切换外壳、塔盘与气泡的可见性", (): void => {
  const scene = new T.Scene();
  const plant = create({ scene, fabric: new Fabric(), settings: {}, pixels: { value: 720 } });
  const { lid, beds, cloudlet } = plant.nodes;
  for (const [casing, bubbles, stream] of [[0, 1, 1], [1, 1, 0], [0, 0, 1]]) {
    const state = { casing, bubbles, stream, t: 0, view: 0, cut: 2, feed: 1, ratePct: 100 };
    plant.frame(state, sample(state));
    assert.equal(lid.visible, !!casing);
    assert.equal(beds.visible, !casing);
    assert.equal(cloudlet.visible, !casing && !!bubbles);
    scene.traverse((node: T.Object3D): void => { assert.equal(typeof node.visible, "boolean"); });
  }
  disposeScene(scene);
});
