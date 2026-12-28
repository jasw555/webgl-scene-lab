import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeOffshore, encodeOffshore, unitName, type OffshoreSnapshot } from "../src/shared/utils/offshoreLink.ts";

const snapshot: OffshoreSnapshot = {
  unit: 3,
  position: [-2918765.123456789, 4781832.987654321, 3045567.246810121],
  heading: 6.223456789012345, pitch: -0.6987654321098765, roll: 4.133768392e-12,
  view: "grid", range: 1273.5, elapsed: 831.25037, manual: true, flow: false, labels: true, night: false, running: true,
};

test("机舱往返完整保留地固坐标、弧度及各图层状态，参数顺序不影响还原", (): void => {
  const search = encodeOffshore(snapshot);
  assert.ok(search.startsWith("?"));
  assert.deepEqual(decodeOffshore(search), snapshot);
  const params = new URLSearchParams(search);
  params.sort();
  assert.deepEqual(decodeOffshore(`?${params}`), snapshot);
});

test("首末机组、零坐标分量、零角度和全部关闭的开关可往返", (): void => {
  assert.equal(unitName(1), "WT-01");
  assert.equal(unitName(20), "WT-20");
  for (const unit of [1, 20]) {
    const state: OffshoreSnapshot = {
      unit, position: [0, 0, 6357752.314245], heading: 0, pitch: -0, roll: 0,
      view: "near", range: 173.4, elapsed: 0, manual: false, flow: false, labels: false, night: false, running: false,
    };
    assert.deepEqual(decodeOffshore(encodeOffshore(state)), state);
  }
});

test("独立入口及无效来源不启用海图返回", (): void => {
  for (const search of ["", "?", "?unit=2", "?from=offshore", "?from=%E0%A4%A"]) {
    assert.equal(decodeOffshore(search), null);
  }
  const params = new URLSearchParams(encodeOffshore(snapshot));
  params.set("from", "warehouse");
  assert.equal(decodeOffshore(`?${params}`), null);
});

test("任意字段缺失或重复均放弃还原，不用默认值拼凑快照", (): void => {
  const search = encodeOffshore(snapshot);
  new URLSearchParams(search).forEach((value: string, key: string): void => {
    const params = new URLSearchParams(search);
    params.delete(key);
    assert.equal(decodeOffshore(`?${params}`), null, `缺少 ${key}`);
    params.append(key, value);
    params.append(key, value);
    assert.equal(decodeOffshore(`?${params}`), null, `重复 ${key}`);
  });
});

test("拒绝越界机组、异常坐标、非法弧度和含混的开关值", (): void => {
  const invalid: Record<string, string[]> = {
    unit: ["0", "21", "1.5", "0x10", "9x"],
    x: ["", " ", "NaN", "1e300"], y: ["Infinity"], z: ["-Infinity"],
    heading: ["NaN", "7"], pitch: ["-2", "1.6"], roll: ["-7", "Infinity"],
    view: ["unknown"], range: ["0", "9000"], elapsed: ["-1", "Infinity"], manual: ["true"], flow: ["false"], labels: ["2"], night: [""], running: ["-1"],
  };
  for (const [key, values] of Object.entries(invalid)) {
    for (const value of values) {
      const params = new URLSearchParams(encodeOffshore(snapshot));
      params.set(key, value);
      assert.equal(decodeOffshore(`?${params}`), null, `${key}=${value}`);
    }
  }
  const params = new URLSearchParams(encodeOffshore(snapshot));
  for (const key of ["x", "y", "z"]) params.set(key, "0");
  assert.equal(decodeOffshore(`?${params}`), null);
});
