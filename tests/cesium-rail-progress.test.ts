import { test } from "node:test";
import assert from "node:assert/strict";
import { district } from "../src/pages/cesium/rail-progress/district.ts";
import { buildSection } from "../src/pages/cesium/rail-progress/viaduct.ts";
import {
  deadline, endDay, phases, progress, sections, spanCount, totals,
} from "../src/pages/cesium/rail-progress/schedule.ts";

test("轨交开工前为空，交工后各标段全部完工，前后桥墩竣工后才能架梁", (): void => {
  for (let i = 0; i < sections.length; i++) {
    assert.deepEqual(totals(i, 0), { actual: 0, plan: 0 });
    assert.deepEqual(totals(i, endDay), { actual: 12, plan: 12 });
    for (let span = 0; span < spanCount; span++) {
      const first = span > 0 ? deadline(i, span - 1, 0) : i === 0 ? deadline(0, 0, 0) : deadline(i - 1, spanCount - 1, 0);
      for (const mode of ["actual", "plan"] as const) {
        assert.ok(first[mode] < deadline(i, span, 1)[mode]);
        assert.ok(deadline(i, span, 0)[mode] < deadline(i, span, 1)[mode]);
        assert.ok(deadline(i, span, 1)[mode] < deadline(i, span, 2)[mode]);
      }
    }
  }
});

test("对比模式同时存在提前和滞后，工期回拖时施工进度按原节点恢复", (): void => {
  const bridge = progress(2, 68);
  assert.deepEqual(bridge, [{ plan: 4, actual: 4 }, { plan: 4, actual: 3 }, { plan: 2, actual: 0 }]);
  assert.deepEqual(totals(4, 68), { plan: 2, actual: 2 });
  assert.ok(totals(4, 69).actual > totals(4, 69).plan);
  assert.deepEqual(progress(2, 68), bridge);
});

test("实际合批几何用稳定的拾取标识，着色器日期与标段明细逐项一致", (): void => {
  const models = [district(), ...sections.map(buildSection)];
  for (const [index, instance] of models.entries()) {
    assert.equal(instance.id, index);
    const { attributes, indices } = instance.geometry;
    const points = attributes.position?.values;
    const dates = attributes.st?.values;
    assert.ok(points && dates);
    assert.ok(points.length > 0 && indices.length > 0);
    assert.equal(points.length / 3, dates.length / 2);
    const found = new Set<string>();
    for (let i = 0; i < dates.length; i += 2) found.add(dates[i] + "/" + dates[i + 1]);
    const expected = new Set(["0/0"]);
    if (index > 0) for (let span = 0; span < spanCount; span++) for (let phase = 0; phase < phases.length; phase++) {
      const { plan, actual } = deadline(index - 1, span, phase);
      expected.add(plan + "/" + actual);
    }
    assert.deepEqual(found, expected);
    for (const value of points) assert.ok(Number.isFinite(value));
    for (const vertex of indices) assert.ok(vertex >= 0 && vertex < points.length / 3);
  }
});
