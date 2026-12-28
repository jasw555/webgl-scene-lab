import { PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import { branches, offsetOf, types } from "./network";
import type { State } from "./state";

interface Rig {
  update(s: State, width: number, height: number, dt: number, instant: boolean, reduced: boolean): boolean;
  dispose(): void;
}

function viewpoint(s: State, w: number, h: number): [Vector3, Vector3] {
  const aspect = w / h;
  const narrow = w < 640;
  const x = branches[s.zone][0] + offsetOf(s.selected);
  // 以原场景五个机位为基准，按剩余画幅为街区、支管和操作区留白。
  const poses = [
    [.8, -.012 + s.lift * .18, .68, .394, .37, 90],
    [-.7, 2.36, -1, -.42, .774, 98],
    [x, types[s.selected][3], 1.6, .31, .81, 62 + s.selected * 2 + (s.lift - 3.4) * .9],
    [-24, -3.65, 14.57, .41, .33, 21.1],
    [18.5, -9.07, 7.62, .28, .55, 26.25],
  ];
  const [cx, cy, cz, yaw, elevation, distance] = poses[s.view];
  let scale = Math.max(1, (s.view < 2 ? (narrow ? 1.36 : 1.54) : s.view === 2 ? .97 : 1.28) / aspect);
  if (narrow && s.view >= 2) scale = Math.max(scale, h < 510 ? 1.77 : 1.43);
  const target = new Vector3(cx, cy, cz);
  const offset = new Vector3().setFromSphericalCoords(distance * scale, Math.PI / 2 - elevation, yaw);
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const up = new Vector3().crossVectors(offset, right).normalize();
  if (s.view >= 2) {
    if (narrow) target.addScaledVector(up, -.105 * offset.length());
    else target.addScaledVector(right, .14 * offset.length());
  }
  if (s.view === 2) target.addScaledVector(up, .011 * offset.length());
  else if (s.view === 1) target.addScaledVector(up, -.025 * offset.length());
  else target.addScaledVector(up, -.039 * offset.length());
  return [target.clone().add(offset), target];
}

export function createRig(camera: PerspectiveCamera, canvas: HTMLCanvasElement, manual: () => void, invalidate: () => void): Rig {
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 420;
  controls.minPolarAngle = .04;
  controls.maxPolarAngle = Math.PI / 2 - .066;
  const focus = createCameraFocus(camera.position, controls.target);
  let manualView = false, gesture = false, updating = false, remaining = 0;
  let index = -1, time = 0;
  const vertical = new Vector3(0, 1, 0);
  function start(): void { gesture = true; }
  function end(): void { gesture = false; }
  function changed(): void {
    if (updating) return;
    if (gesture) {
      gesture = false;
      manualView = true;
      focus.cancel();
      remaining = 0;
      manual();
    }
    invalidate();
  }
  controls.addEventListener("start", start);
  controls.addEventListener("end", end);
  controls.addEventListener("change", changed);

  function update(s: State, width: number, height: number, dt: number, instant: boolean, reduced: boolean): boolean {
    if (instant || s.focus !== index || (reduced && remaining > 0)) {
      index = s.focus;
      remaining = instant || reduced ? 0 : .92;
      manualView = false;
      time = 0;
      const [eye, target] = viewpoint(s, width, height);
      focus.moveTo(eye, target, remaining);
    }
    focus.update(dt);
    remaining = Math.max(0, remaining - dt);
    if (remaining === 0 && !reduced && s.running && !manualView) {
      const delta = .054 * (Math.sin((time + dt) * .13) - Math.sin(time * .13));
      camera.position.sub(controls.target).applyAxisAngle(vertical, delta).add(controls.target);
      time += dt;
    }
    updating = true;
    controls.update();
    updating = false;
    camera.updateMatrixWorld();
    return remaining > 0;
  }
  function dispose(): void {
    controls.removeEventListener("start", start);
    controls.removeEventListener("end", end);
    controls.removeEventListener("change", changed);
    controls.dispose();
  }
  return { update, dispose };
}
