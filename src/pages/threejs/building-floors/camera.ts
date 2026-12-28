import { Vector3 } from "three";
import { towers, levelHeight } from "./plan";
import { gap } from "./stack";
import type { BuildingState } from "./state";

export interface Viewpoint { target: Vector3; position: Vector3 }

/** 视锥垂直角固定为 34°，根据容器宽度为窄屏留出横向空间。 */
export function viewpoint(state: BuildingState, aspect: number, room?: Vector3): Viewpoint {
  const { mode, spread, level } = state;
  const tower = towers[state.tower];
  const target = new Vector3();
  let yaw = .47;
  let elevation = .354;
  let range = 249 * Math.max(1, 1.12 / aspect);
  target.y = 38;
  if (mode === "stack") {
    const height = tower.n * (levelHeight + spread * gap);
    const inspecting = state.popup;
    target.set(-5, height * .5, 0);
    const selectedHeight = (level - .5) * (levelHeight + spread * gap);
    if (inspecting) target.y += (selectedHeight - target.y) * .62;
    yaw = .56;
    elevation = .28;
    range = Math.max(112 / aspect, (height + 38) * (inspecting ? 1.26 : 1.93), 142);
  } else if (mode === "floor") {
    target.set(0, -1.1, 0);
    yaw = .467;
    elevation = .86;
    range = 84 * (tower.w / 37) * Math.max(1, 1.08 / aspect);
    if (room) {
      target.copy(room);
      target.y = .65;
      elevation = .94;
      range *= .64;
      if (aspect < .97) target.y -= range * .115;
      else target.addScaledVector(new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), range * .102);
    }
  }
  const position = new Vector3().setFromSphericalCoords(range, Math.PI / 2 - elevation, yaw).add(target);
  return { target, position };
}
