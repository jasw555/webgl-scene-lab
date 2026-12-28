import assert from "node:assert/strict";
import test from "node:test";
import { createVolume, cubeSize, fieldMM, flaws, indexAt, offsetMM, size, worldAt } from "../src/pages/threejs/tomogram/volume.ts";
import { flawSection, scanDepth, sectionNormal, setControl, setView } from "../src/pages/threejs/tomogram/slice.ts";

test("工业 CT · 中孔、螺孔和外部保持为空气，三个标记落在铸件缺陷中", (): void => {
  const data = createVolume();
  assert.equal(data.length, 128 ** 3);
  for (const x of [64, 111, 127]) assert.equal(data[indexAt(x, 64, 64)], 0);
  assert.ok(data[indexAt(90, 64, 64)] > 0 && data[indexAt(90, 64, 64)] < 255);
  for (const flaw of flaws) {
    const [x, y, z] = flaw.voxel;
    assert.equal(data[indexAt(x, y, z)], 255);
    assert.equal(data[indexAt(x, y, z + flaw.radius)], 255);
    assert.notEqual(data[indexAt(x, y, z + flaw.radius + 1)], 255);
    const { depth, az, tilt } = flawSection(flaw);
    assert.equal(depth, offsetMM(z));
    assert.deepEqual(sectionNormal(az, tilt), [0, 0, 1]);
    assert.equal(depth / fieldMM, worldAt(z) / cubeSize - .5 / size);
  }
});

test("工业 CT · 正交机位对应三个切面，任意斜切法向归一，手动改偏移接管扫描", (): void => {
  const values = { mode: 0, depth: 0, az: 0, tilt: 0 };
  for (const [view, axis] of [[1, 1], [2, 2], [3, 0]]) {
    setView(view, values);
    assert.equal(values.mode, 3);
    assert.equal(sectionNormal(values.az, values.tilt)[axis], 1);
  }
  setView(4, values);
  assert.equal(values.mode, 2);
  assert.ok(Math.abs(Math.hypot(...sectionNormal(values.az, values.tilt)) - 1) < 1e-10);
  values.mode = 4;
  setControl("depth", values);
  assert.equal(values.mode, 3);
  assert.ok(Math.abs(scanDepth(10) - scanDepth(0)) < 1e-10);
  assert.ok(scanDepth(2.5) > 0 && scanDepth(7.5) < 0);
});
