import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, InstancedMesh, Material, Mesh, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { createTurbine } from "../src/pages/threejs/wind-turbine/createTurbine.ts";
import { partIds } from "../src/pages/threejs/wind-turbine/parts.ts";
import { createAnchorProjector } from "../src/shared/threejs/effects/projectAnchor.ts";

test("透明机舱允许射线选中齿轮箱，切换外壳和线框后拾取对象不变", (): void => {
  const model = createTurbine();
  try {
    model.root.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(0.45, 0, 10), new Vector3(0, 0, -1));
    const first = ray.intersectObjects(model.pickable, false)[0];
    assert.equal(model.owner.get(first.object), "gearbox");
    model.show(false, true, null);
    assert.equal(ray.intersectObjects(model.pickable, false)[0].object, first.object);
    assert.ok(model.pickable.some((o: Mesh): boolean => o instanceof InstancedMesh));
  } finally { model.dispose(); }
});

test("九类部件可分别隔离，隐藏的网格不会拦截点击", (): void => {
  const model = createTurbine();
  try {
    const all = model.pickable.length;
    for (const id of partIds) {
      model.show(true, false, id);
      assert.ok(model.pickable.length > 0 && model.pickable.length < all);
      assert.ok(model.pickable.every((o: Mesh): boolean => model.owner.get(o) === id));
      assert.ok(model.meshes.get(id)?.length);
      assert.ok(model.anchors.has(id));
    }
    model.show(true, false, null);
    assert.equal(model.pickable.length, all);
  } finally { model.dispose(); }
});

test("拆合移动机舱和屏幕锚点，回到零进度时投影与初值一致", (): void => {
  const model = createTurbine();
  try {
    const camera = new PerspectiveCamera(32, 1.6, 0.1, 150);
    camera.position.set(-10, 6, 12);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const project = createAnchorProjector();
    const generator = model.anchors.get("generator");
    assert.ok(generator);
    const initial = project(generator, camera, 1200, 750);
    assert.ok(initial.visible);
    model.view.setProgress(1);
    const moved = project(generator, camera, 1200, 750);
    assert.ok(moved.x > initial.x);
    assert.ok(Math.abs(model.rotor.position.x + 4.05) < 1e-9);
    model.view.reset();
    assert.deepEqual(project(generator, camera, 1200, 750), initial);
  } finally { model.dispose(); }
});

test("卸载整机时释放共享几何、材质和实例缓冲，各资源只释放一次", (): void => {
  const model = createTurbine();
  const shared = model.pickable.find((o: Mesh): boolean => o.geometry instanceof BoxGeometry);
  const instance = model.pickable.find((o: Mesh): boolean => o instanceof InstancedMesh);
  assert.ok(shared?.material instanceof Material && instance instanceof InstancedMesh);
  const releases = { geometry: 0, material: 0, instances: 0 };
  shared.geometry.addEventListener("dispose", (): void => { releases.geometry++; });
  shared.material.addEventListener("dispose", (): void => { releases.material++; });
  instance.addEventListener("dispose", (): void => { releases.instances++; });
  model.show(false, true, "shaft");
  model.dispose();
  assert.deepEqual(releases, { geometry: 1, material: 1, instances: 1 });
});
