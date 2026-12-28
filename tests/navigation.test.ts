import assert from "node:assert/strict";
import test from "node:test";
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
