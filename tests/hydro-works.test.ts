import test from "node:test";
import assert from "node:assert/strict";
import { advance, applyProfile, initialFlow } from "../src/pages/threejs/hydro-works/flow.ts";
import { gateRotation, FULL_LIFT, GATE_LIP_ANGLE, GATE_RADIUS, GATE_PIVOT_Y, SILL_Y } from "../src/pages/threejs/hydro-works/engine/site.ts";
import { createDischargeHistory } from "../src/pages/threejs/hydro-works/engine/water-fields.js";

test("水利枢纽 · 三孔独立运行，水位与出流限速变化，闭闸后可复位", (): void => {
  const flow = initialFlow();
  const values: Record<string, number> = {};
  applyProfile(0, values);
  advance(flow, values, 0, true);
  const baseline = structuredClone(flow);
  values.gate2 = 0;
  advance(flow, values, .1, false);
  assert.ok(flow.openings[1] > 0 && flow.openings[1] < baseline.openings[1]);
  assert.equal(flow.flows[0], baseline.flows[0]);
  assert.equal(flow.flows[2], baseline.flows[2]);
  advance(flow, values, 0, true);
  assert.equal(flow.flows[1], 0);
  applyProfile(1, values);
  advance(flow, values, .1, false);
  assert.ok(flow.level > baseline.level && flow.level < 56);
  advance(flow, values, 0, true);
  assert.ok(flow.tail > baseline.tail);
  applyProfile(3, values);
  advance(flow, values, 0, true);
  assert.deepEqual(flow.flows, [0, 0, 0]);
  applyProfile(0, values);
  advance(flow, values, 0, true);
  assert.deepEqual(flow, baseline);
});

test("水利枢纽 · 弧门底缘与泄流水深采用同一升程", (): void => {
  for (const opening of [0, .125, .5, .86, 1]) {
    const lip = GATE_PIVOT_Y + GATE_RADIUS * Math.sin(GATE_LIP_ANGLE + gateRotation(opening));
    assert.ok(Math.abs(lip - SILL_Y - opening * FULL_LIFT) < 1e-8);
  }
});

test("水利枢纽 · 闸门关闭时已离开闸口的水仍会到达消力池", (): void => {
  const history = createDischargeHistory();
  const source = new Float64Array([320, .6, 8, 0, 0, 0, 0, 0, 0]);
  const sample = new Float64Array(3);
  history.update(0, source, true);
  source.fill(0);
  history.update(.125, source);
  history.sample(0, 0, sample);
  assert.equal(sample[0], 0);
  history.sample(0, 3, sample);
  assert.ok(Math.abs(sample[0] - 320) < 3);
  history.sample(1, 3, sample);
  assert.equal(sample[0], 0);
  history.update(0, source, true);
  history.sample(0, 3, sample);
  assert.equal(sample[0], 0);
});
