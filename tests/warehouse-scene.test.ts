import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Mesh, MeshStandardMaterial, Raycaster, Vector3, type Object3D } from "three";
import { createWarehouse, type Warehouse } from "../src/pages/threejs/warehouse-agv/warehouse.ts";
import { siteIds, type SiteId } from "../src/pages/threejs/warehouse-agv/sites.ts";
import { createTransport, duration, sampleTransport, type Pose } from "../src/pages/threejs/warehouse-agv/transport.ts";
import { createPartHighlight } from "../src/shared/threejs/effects/partHighlight.ts";

async function load(): Promise<Warehouse> {
  const data = await readFile(new URL("../public/models/warehouse.glb", import.meta.url));
  const gltf = await new GLTFLoader().parseAsync(new Uint8Array(data).buffer, "");
  return createWarehouse(gltf.scene);
}

function pick(model: Warehouse, x: number, z: number): SiteId | undefined {
  model.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(x, 10, z), new Vector3(0, -1, 0));
  const hit = ray.intersectObjects(model.pickable, false)[0];
  return hit && model.owner.get(hit.object);
}

test("实物模型只保留一辆车，移除仓内看板，六类设备可独立高亮", async (): Promise<void> => {
  const model = await load();
  const highlight = createPartHighlight();
  try {
    let vehicles = 0;
    model.root.traverse((node: Object3D): void => {
      if (node.name.startsWith("AGV_Robot_")) vehicles++;
      assert.ok(!node.name.startsWith("Holo_"));
    });
    assert.equal(vehicles, 1);
    let last: Mesh | undefined;
    let material: Mesh["material"] | undefined;
    for (const id of siteIds) {
      const meshes = model.members.get(id);
      assert.ok(meshes?.length, id);
      const body = meshes.find((mesh: Mesh): boolean => mesh.material instanceof MeshStandardMaterial);
      assert.ok(body, id);
      const original = body.material;
      const signals = meshes.filter((mesh: Mesh): boolean => !(mesh.material instanceof MeshStandardMaterial));
      const lights = signals.map((mesh: Mesh): Mesh["material"] => mesh.material);
      highlight.set(meshes, "selected");
      assert.notEqual(body.material, original);
      signals.forEach((mesh: Mesh, index: number): void => assert.equal(mesh.material, lights[index]));
      if (last) assert.equal(last.material, material);
      last = body;
      material = original;
    }
  } finally { highlight.dispose(); model.dispose(); }
});

test("实际射线随车移动，装货前、在途、入库后点击箱体归属正确，输送带锚点保持不动", async (): Promise<void> => {
  const model = await load();
  let releases = 0;
  try {
    const anchor = model.anchors.get("belt");
    const moving = model.anchors.get("agv");
    assert.ok(anchor && moving);
    const start = anchor.getWorldPosition(new Vector3());
    const assertHit = (pose: Pose, owner: SiteId): void => {
      model.update(pose, 1);
      assert.equal(pick(model, pose.cargoX, pose.cargoZ), owner);
      const point = moving.getWorldPosition(new Vector3());
      assert.ok(Math.abs(point.x - pose.x) < 1e-6 && Math.abs(point.z - pose.z) < 1e-6);
      assert.deepEqual(anchor.getWorldPosition(new Vector3()), start);
    };
    assertHit(sampleTransport(createTransport()), "belt");
    for (let x = -15.9; x < -8.1; x += 0.037) {
      assert.equal(pick(model, x, -5.3), "belt", `辊道漏选位置 ${x}`);
    }
    assertHit(sampleTransport({ phase: "loaded", elapsed: duration.loaded * 0.48, cycle: 0 }), "agv");
    assertHit(sampleTransport({ phase: "unloading", elapsed: duration.unloading * 0.75, cycle: 0 }), "rack");
    const end = sampleTransport({ phase: "returning", elapsed: duration.returning, cycle: 0 });
    assert.equal(end.incomingX, sampleTransport(createTransport()).cargoX);
    model.guide.children[0].traverse((node: Object3D): void => {
      if (node instanceof Mesh) node.geometry.addEventListener("dispose", (): void => { releases++; });
    });
  } finally { model.dispose(); }
  assert.equal(releases, 1);
});
