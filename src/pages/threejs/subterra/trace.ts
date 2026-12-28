import * as T from "three";
import { createFlowPath, type FlowPath } from "../../../shared/threejs/effects/flowPath.ts";
import { branchLayout } from "./layout.ts";
import { type Frame, types } from "./network.ts";

/** 取一条实际通往后排街区的接户管，按流向从分区阀连到立管，或反向汇入。 */
export function tracePoints(k: number, zone: number, lift: number): T.Vector3[] {
  const layout = branchLayout(k, zone);
  const rain = k === 2;
  const main = layout.main[0].slice();
  const lateral = layout.laterals[0].slice();
  if (rain) { main.reverse(); lateral.reverse(); }
  // 在三通处转向，不延伸到后方环管。
  main.pop();
  const end = lateral[lateral.length - 1];
  const path: T.Vector3Tuple[] = [...main, ...lateral, [end[0], lift - .73, end[2]]];
  if (rain) path.reverse();
  const samples: T.Vector3[] = [];
  for (let i = 1; i < path.length; i++) {
    const a = new T.Vector3(...path[i - 1]);
    const b = new T.Vector3(...path[i]);
    const n = Math.ceil(a.distanceTo(b) / .7);
    for (let j = 0; j < n; j++) samples.push(a.clone().lerp(b, j / n));
  }
  samples.push(new T.Vector3(...path[path.length - 1]));
  return samples;
}

export interface Tracker {
  update(s: Frame, lift: number, dt: number, running: boolean, reduced: boolean): void;
  dispose(): void;
}

export function createTracker(scene: T.Scene): Tracker {
  let effect: FlowPath | undefined;
  let last = "";
  function dispose(): void {
    if (!effect) return;
    scene.remove(effect.mesh);
    effect.dispose();
    effect = undefined;
  }
  function update(s: Frame, lift: number, dt: number, running: boolean, reduced: boolean): void {
    if (s.view !== 2 || !s.flow) {
      if (effect) effect.mesh.visible = false;
      return;
    }
    const key = [s.selected, s.zone, lift].join("/");
    if (last !== key || !effect) {
      dispose();
      const points = tracePoints(s.selected, s.zone, lift);
      effect = createFlowPath(points, points, .105);
      effect.mesh.name = types[s.selected][0] + "追踪路径";
      scene.add(effect.mesh);
      effect.update(0, true, false, true);
      last = key;
    }
    effect.update(dt, true, running, reduced);
  }
  return { update, dispose };
}
