import assert from "node:assert/strict";
import test from "node:test";
import { changeDisplay, initialDisplay } from "../src/shared/components/Layout/display.ts";
import { getExampleEngine } from "../src/shared/components/Layout/NavigationBar/navigation.ts";

test("导航依据完整引擎路径段判断，兼容编码和默认入口", (): void => {
  assert.equal(getExampleEngine("/cesium/globe"), "cesium");
  assert.equal(getExampleEngine("/cesium"), "cesium");
  assert.equal(getExampleEngine("/%63esium/globe"), "cesium");
  assert.equal(getExampleEngine("/cesium-other/globe"), "three");
  assert.equal(getExampleEngine("/three/materials"), "three");
  assert.equal(getExampleEngine("/"), "three");
});

test("导航与路由一致，解码后的引擎路径段不区分大小写", (): void => {
  assert.equal(getExampleEngine("/Cesium/globe"), "cesium");
  assert.equal(getExampleEngine("/%43ESIUM/tiles3d"), "cesium");
  assert.equal(getExampleEngine("/CESIUM-other/globe"), "three");
});

test("畸形百分号路径进入 404，不使导航解码崩溃", (): void => {
  assert.equal(getExampleEngine("/cesium/%"), "cesium");
  assert.equal(getExampleEngine("/cesium/%E0%A4%A"), "cesium");
  assert.equal(getExampleEngine("/%/globe"), "three");
  assert.equal(getExampleEngine("/%E0%A4%A/globe"), "three");
});

test("收起和展开目录不改变浏览模式", (): void => {
  const collapsed = changeDisplay(initialDisplay, "toggleDirectory");
  assert.equal(collapsed.collapsed, true);
  assert.equal(collapsed.mode, "normal");
  assert.deepEqual(changeDisplay(collapsed, "toggleDirectory"), initialDisplay);
});

test("退出原生或网页全屏时恢复进入前的目录状态", (): void => {
  for (const initial of [initialDisplay, changeDisplay(initialDisplay, "toggleDirectory")]) {
    for (const mode of ["native", "page"] as const) {
      const full = changeDisplay(initial, mode);
      assert.equal(full.collapsed, true);
      assert.deepEqual(changeDisplay(full, "normal"), initial);
      const expanded = changeDisplay(full, "toggleDirectory");
      assert.equal(expanded.collapsed, false);
      assert.equal(expanded.mode, mode);
      assert.deepEqual(changeDisplay(expanded, "normal"), initial);
    }
  }
});
