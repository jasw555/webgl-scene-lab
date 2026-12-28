import * as T from "three";
import { createPartHighlight } from "../../../shared/threejs/effects/partHighlight.ts";
import type { PickTargets } from "../../../shared/threejs/effects/meshPicking.ts";
import type { Gallery } from "./pipes.ts";
import { nearestBranch, branches } from "./network.ts";
import type { State, Target } from "./state.ts";

export interface Targets extends PickTargets<Target> {
  refresh(state: State): void;
  mark(state: State, hover: Target | null): void;
  dispose(): void;
}

export function createTargets(city: T.Group, pump: T.Group, basin: T.Group, pipes: Gallery): Targets {
  const highlight = createPartHighlight();
  const owner = new Map<T.Object3D, Target>();
  const pickable: T.Mesh[] = [];
  const equipment: Record<"pump" | "basin", T.Mesh[]> = { pump: [], basin: [] };
  let current: State;
  function register(root: T.Group, id: Target): void {
    root.traverseVisible((part: T.Object3D): void => {
      if (!(part instanceof T.Mesh)) return;
      owner.set(part, id);
      pickable.push(part);
      if ((id === "pump" || id === "basin") && !part.material.transparent) equipment[id].push(part);
    });
  }

  function refresh(state: State): void {
    current = state;
    owner.clear();
    pickable.length = equipment.pump.length = equipment.basin.length = 0;
    register(city, "city");
    register(pump, "pump");
    register(basin, "basin");
    for (const [k, layer] of pipes.mains.entries()) {
      if (!layer.parent.visible) continue;
      // 负值标记跨区网格。弯管即使伸到隔壁街区也按真实支路归属处理。
      register(layer.parent, -1 - k);
      for (const [zone, lines] of layer.parts.entries()) {
        for (const line of lines) owner.set(line.tube, k * branches.length + zone);
      }
    }
  }

  function mark(s: State, hover: Target | null): void {
    if (hover === "pump" || hover === "basin") highlight.set(equipment[hover], "hover");
    else if (s.popup && (s.view === 3 || s.view === 4)) highlight.set(equipment[s.view === 3 ? "pump" : "basin"], "selected");
    else highlight.clear();
  }

  return {
    owner, pickable, refresh, mark,
    resolveHit(id: Target, hit: T.Intersection<T.Mesh>): Target {
      if (id === "city" && current.view === 1) return current.selected * branches.length + nearestBranch(hit.point.x, 0);
      if (typeof id !== "number" || id >= 0) return id;
      const k = -1 - id;
      return k * branches.length + nearestBranch(hit.point.x, k);
    },
    dispose: highlight.dispose,
  };
}
