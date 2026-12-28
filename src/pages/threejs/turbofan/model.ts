import * as T from "three";
import { createExplodedView } from "../../../shared/threejs/effects/explodedView.ts";
import { mount, mesh } from "../../../shared/threejs/effects/fabric.ts";
import type { PickTargets } from "../../../shared/threejs/effects/meshPicking.ts";
import { airflow, studio } from "./airflow.ts";
import { assemble, offsets } from "./engine.ts";
import type { State } from "./state.ts";
import type { Cycle, Motion } from "./cycle.ts";

const points: T.Vector3Tuple[] = [
  [1.29, 1.49, 2.92], [.95, .34, 1.55], [.59, .86, .39],
  [.84, -.34, -1.15], [.89, .23, -2.45], [.69, .64, -3.93],
];
const sections = [[3.25, 1.9], [1.85, .92], [.18, .91], [-1.12, .87], [-2.46, .94], [-3.84, .87]];

export interface Model extends PickTargets<number> {
  meshes: T.Mesh[][];
  anchors: T.Group[];
  sensor: T.Group;
  update(s: State, m: Cycle, p: Motion, gap: number): void;
}

export function buildModel(scene: T.Scene, compact: boolean): Model {
  studio(scene);
  const heat = { power: { value: .7 }, z: { value: -1.13 }, clock: { value: 0 } };
  const { groups, shafts, low, high, close, rims } = assemble(scene, heat);
  const wind = airflow(scene, compact);
  const spread = createExplodedView(groups.map((object: T.Group, i: number) =>
    ({ object, offset: new T.Vector3(0, 0, offsets[i]) })));
  const anchors = groups.map((group: T.Group, i: number): T.Group => mount(group, ...points[i]));
  const owner = new Map<T.Mesh, number>();
  const pickable: T.Mesh[] = [];
  const meshes = groups.map((group: T.Group, index: number): T.Mesh[] => {
    const parts: T.Mesh[] = [];
    group.traverse((item: T.Object3D): void => {
      if (!(item instanceof T.Mesh)) return;
      owner.set(item, index);
      parts.push(item);
    });
    return parts;
  });

  // 取样环和流线位于交互分组以外，避免覆盖叶片的射线命中。
  const probe = mount(scene);
  const paint = new T.MeshBasicMaterial({ color: 0x5bdbff, transparent: true, depthWrite: false, depthTest: false });
  const circle = mesh(probe, new T.TorusGeometry(1, .009, 8, 96), paint);
  circle.renderOrder = 3;
  const sensor = mount(probe);
  mesh(sensor, new T.SphereGeometry(.044, 12, 8), paint).renderOrder = 4;
  let layout = -1, isolated: number | null = null;

  function visibility(s: State): void {
    layout = s.layout;
    isolated = s.only ? s.selected : null;
    for (const part of close) part.visible = layout === 0;
    for (const part of rims) part.visible = layout !== 0;
    shafts.visible = isolated === null;
    pickable.length = 0;
    groups.forEach((group: T.Group, i: number): void => {
      group.visible = isolated === null || isolated === i;
      group.traverseVisible((item: T.Object3D): void => {
        if (item instanceof T.Mesh) pickable.push(item);
      });
    });
  }

  function update(s: State, m: Cycle, p: Motion, gap: number): void {
    if (s.layout !== layout || isolated !== (s.only ? s.selected : null)) visibility(s);
    spread.setProgress(gap);
    for (const r of low) r.rotation.z = p.low;
    for (const r of high) r.rotation.z = p.high;
    wind.jet.visible = s.air && !s.only;
    wind.u.clock.value = heat.clock.value = p.flow;
    wind.u.strength.value = heat.power.value = m.k;
    wind.u.gap.value = gap;
    heat.z.value = -1.13 + groups[3].position.z;
    probe.visible = s.probe !== null;
    if (s.probe === null) return;
    const [z, radius] = sections[s.probe];
    probe.position.z = z + groups[s.probe].position.z;
    circle.scale.setScalar(radius);
    sensor.position.set(radius * .8, radius * .6, 0);
    paint.color.setHex(s.probe < 3 ? 0x55dcff : 0xff8c2f).multiplyScalar(2.4);
  }
  return { anchors, owner, meshes, pickable, sensor, update };
}
