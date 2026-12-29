import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { disposeScene } from "../src/shared/threejs/effects/disposeScene.ts";
import { createPartHighlight } from "../src/shared/threejs/effects/partHighlight.ts";
import { buildPlant } from "../src/pages/threejs/factory/plant.ts";
import { plantTargets } from "../src/pages/threejs/factory/model.ts";
import { createBuildingSweep } from "../src/pages/threejs/factory/sweep.ts";

test("智慧工厂 · 塔壳、厂房和设备独立合批，点选一栋建筑不影响另一栋", (): void => {
  const scene = new T.Scene();
  const texture = new T.Texture();
  const plant = buildPlant(scene, { paintMap: texture, concreteMap: texture, grassMap: texture });
  const targets = plantTargets(plant);
  assert.equal(new Set(targets.map((part): string => part.name)).size, 16);
  assert.equal(plant.fans.length, 4);
  scene.updateMatrixWorld();
  for (const part of targets) {
    const group = part.objects?.[0];
    assert.ok(group && part.pose, part.name);
    const [x, y, z, yaw, pitch, radius] = part.pose({
      view: 0, selected: null, t: 0, paused: true, values: {},
    });
    // 进近方向上应首先命中选定的建筑，检查配套房不会吞没风机等小设备。
    const offset = new T.Vector3().setFromSphericalCoords(radius, Math.PI / 2 - pitch, yaw);
    const from = new T.Vector3(x, y, z).add(offset);
    const first = new T.Raycaster(from, offset.negate().normalize()).intersectObject(scene)[0];
    assert.ok(first && group.getObjectById(first.object.id), part.name);
  }
  const cooling = plant.groups.get("cooling")!;
  const ray = new T.Raycaster(new T.Vector3(-48, 33, 100), new T.Vector3(0, 0, -1));
  assert.match(ray.intersectObject(cooling)[0].object.name, /塔壳/);
  const roof = (key: "boiler1" | "boiler2"): T.Mesh => {
    const mesh = plant.groups.get(key)?.children.find((child: T.Object3D): boolean =>
      child instanceof T.Mesh && plant.panels.has(child.material));
    assert.ok(mesh instanceof T.Mesh);
    return mesh;
  };
  const a = roof("boiler1"), b = roof("boiler2");
  assert.equal(a.material, b.material);
  const highlight = createPartHighlight();
  highlight.set([a], "selected");
  assert.notEqual(a.material, b.material);
  highlight.dispose();
  assert.equal(a.material, b.material);
  let count = 0;
  texture.addEventListener("dispose", (): void => { count++; });
  disposeScene(scene);
  assert.equal(count, 1);
});

test("智慧工厂 · 扫光可中途反向，暂停时切换昼夜和白模无需继续绘制", (): void => {
  const effect = createBuildingSweep();
  effect.update(1, true, .8, .8);
  assert.equal(effect.night.value, .5);
  effect.update(0, true, 1.2, .4);
  assert.equal(effect.night.value, .25);
  effect.update(1, false, 1.2, 0);
  assert.equal(effect.night.value, 1);
  effect.update(2, false, 1.2, 0);
  assert.equal(effect.night.value, 0);
});
