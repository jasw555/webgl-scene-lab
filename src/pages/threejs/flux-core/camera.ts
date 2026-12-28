import { PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import { face, gpuPosition, position, slotY } from "./model";
import type { State } from "./state";

interface Rig {
  update(s: State, w: number, h: number, dt: number, instant: boolean, reduced: boolean): boolean;
  dispose(): void;
}

// 同一排机柜在冷通道内正反相对。镜头停在另一排之前，通过视场角保留十层托盘。
function pose(s: State, aspect: number, narrow: boolean): [Vector3, Vector3, number] {
  const [x, , z] = position(s.rack);
  const dir = face(s.rack);
  const detail = s.popup;
  if (s.view === 1) {
    const lane = z + dir * 2.275;
    if (s.aisle) return [new Vector3(7.22, 1.75, lane), new Vector3(0, 1.996, lane), narrow ? 71 : 59];
    const y = detail ? 2.01 + (slotY(s.slot) - 2.01) * .66 : 2.01;
    const point = new Vector3(x, y, z + dir * .86);
    if (detail && !narrow) point.x += dir * .46;
    if (narrow) point.y -= detail ? .4 : .05;
    const angle = Math.max(narrow ? 98 : 87, Math.atan(.39 / aspect) * 360 / Math.PI);
    return [point.clone().add(new Vector3(.14, .05, dir * (detail ? 1.77 : 2.65))), point, angle];
  }

  const [gx, , gz] = gpuPosition(s.gpu);
  const heat = s.view === 4;
  // 焦点、高度、方位角、仰角、半径和垂直视场角均沿用原例的坐标系。
  const poses = [
    [0, .56, 0, .604, .485, 39.48, 38],
    [],
    [0, .38, 1.77, .51, .585, 25.3, 39],
    [0, 1.15, 0, .65, .81, 28.7, 41],
    [0, 1.19, 0, -.38, 1.03, 44.8, 39],
  ];
  const [cx, cy, cz, yaw, elevation, radius, angle] = poses[s.view];
  const point = new Vector3(cx, cy, cz);
  const scale = Math.max(1, (s.view === 2 ? 1.11 : heat ? 1.13 : s.view === 3 ? 1.15 : 1.32) / aspect);
  let distance = radius * scale;
  if (detail) {
    if (s.view === 2) {
      point.set(gx, 1, gz + s.pull * .0189);
      distance = 12.5 * Math.max(1, .82 / aspect);
    } else if (s.view === 3) {
      point.set(s.part === 1 ? 2.98 : 0, s.peel / 100 * 1.29 + 1.1, 0);
      distance = (s.part === 0 ? 14.5 : 17.5) * Math.max(1, 1.07 / aspect);
    } else {
      point.set(x, 2.7, z);
      distance = 19.5 * Math.max(1, .96 / aspect);
    }
  }
  const offset = new Vector3().setFromSphericalCoords(distance, Math.PI / 2 - elevation, yaw);
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const up = new Vector3().crossVectors(offset, right).normalize();
  if (detail && !narrow) point.addScaledVector(right, .132 * distance);
  const offsetY = detail && narrow ? -.114 : !detail && !narrow && s.view === 3 ? -.092 : -.033;
  point.addScaledVector(up, offsetY * distance);
  return [point.clone().add(offset), point, angle];
}

export function createRig(eye: PerspectiveCamera, canvas: HTMLCanvasElement, manual: () => void, invalidate: () => void): Rig {
  const controls = new OrbitControls(eye, canvas);
  controls.enablePan = false;
  const focus = createCameraFocus(eye.position, controls.target);
  const vertical = new Vector3(0, 1, 0);
  let remaining = 0, revision = -1, time = 0;
  let gesture = false, internal = false, taken = false;
  function start(): void { gesture = true; }
  function end(): void { gesture = false; }
  function changed(): void {
    if (internal) return;
    if (gesture) {
      taken = true;
      gesture = false;
      focus.cancel();
      remaining = 0;
      manual();
    }
    invalidate();
  }
  controls.addEventListener("start", start);
  controls.addEventListener("change", changed);
  controls.addEventListener("end", end);

  function update(s: State, w: number, h: number, dt: number, instant: boolean, reduced: boolean): boolean {
    if (instant || revision !== s.focus || (reduced && remaining > 0)) {
      revision = s.focus;
      remaining = instant || reduced ? 0 : .85;
      taken = false;
      time = 0;
      const inside = s.view === 1;
      const [camera, target, fov] = pose(s, w / h, w < 660);
      eye.fov = fov;
      eye.updateProjectionMatrix();
      controls.minDistance = inside ? s.aisle ? 2 : .67 : 4.5;
      controls.maxDistance = inside ? s.aisle ? 8.1 : 2.78 : 225;
      controls.minPolarAngle = inside ? 1.21 : .075;
      controls.maxPolarAngle = inside ? 1.71 : 1.48;
      // 通道内限制横摆角度，避免镜头转入相对一排机柜内部。
      const yaw = s.aisle ? Math.PI / 2 : face(s.rack) > 0 ? 0 : Math.PI;
      const sweep = s.aisle ? .155 : .86;
      controls.minAzimuthAngle = inside ? yaw - sweep : -Infinity;
      controls.maxAzimuthAngle = inside ? yaw + sweep : Infinity;
      focus.moveTo(camera, target, remaining);
    }
    focus.update(dt);
    remaining = Math.max(0, remaining - dt);
    if (!remaining && !reduced && s.running && !taken && (s.view !== 1 || s.aisle)) {
      const amp = s.aisle ? .022 : (s.tour ? .18 : .036) * (s.view === 3 ? 1.9 : 1);
      const delta = amp * (Math.sin((time + dt) * .17) - Math.sin(time * .17));
      eye.position.sub(controls.target).applyAxisAngle(vertical, delta).add(controls.target);
      time += dt;
    }
    internal = true;
    controls.update();
    internal = false;
    eye.updateMatrixWorld();
    return remaining > 0;
  }
  function dispose(): void {
    controls.removeEventListener("start", start);
    controls.removeEventListener("change", changed);
    controls.removeEventListener("end", end);
    controls.dispose();
  }
  return { update, dispose };
}
