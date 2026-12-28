/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import { clamp } from "@/shared/threejs/effects/math";
import { offsets } from "./engine";
import type { State } from "./state";

// 轴向中心、高度、方位角、俯仰角、视距、视场角。
const poses = [
  [2.81, 0, .213, .056, 8.93, 41],
  [1.55, .1, 1.48, .23, 8.35, 35],
  [.37, .19, 1.807, .27, 6.41, 32],
  [-1.12, .018, 1.33, .294, 5.68, 32],
  [-2.43, 0, 1.59, .2, 6.48, 32],
  [-3.362, 0, 2.591, .168, 7.78, 35],
];
export interface Rig {
  update(s: State, gap: number, dt: number, snap: boolean, reduced: boolean): boolean;
  dispose(): void;
}

export function createRig(eye: T.PerspectiveCamera, canvas: HTMLCanvasElement,
  manual: () => void, invalidate: () => void): Rig {
  const controls = new OrbitControls(eye, canvas);
  controls.enablePan = false;
  controls.minDistance = 2.7;
  controls.maxDistance = 40;
  controls.rotateSpeed = .62;
  controls.zoomSpeed = .79;
  const focus = createCameraFocus(eye.position, controls.target);
  const camera = new T.Vector3(), look = new T.Vector3(), delta = new T.Vector3();
  const dest = new T.Vector3(), center = new T.Vector3(), previous = new T.Vector3();
  const up = new T.Vector3(0, 1, 0), right = new T.Vector3();
  let index = -1, elapsed = 0, moving = 0, startFov = 0;
  let framed = false;
  let taken = false, gesture = false, internal = false;

  function start(): void { gesture = true; }
  function end(): void { gesture = false; }
  function changed(): void {
    if (internal) return;
    if (gesture) {
      taken = true;
      gesture = false;
      moving = 0;
      focus.cancel();
      manual();
    }
    invalidate();
  }
  controls.addEventListener("start", start);
  controls.addEventListener("change", changed);
  controls.addEventListener("end", end);

  function pose(s: State, gap: number): number {
    const wide = eye.aspect >= .84;
    const compact = canvas.clientWidth < 710;
    const short = canvas.clientHeight < 500;
    const all = s.view === -1;
    const [z, y, angle, tilt, radius, fov] = all
      ? [.25, -.27, wide ? .874 : .685, wide ? .211 : .517, 14.85 + 4.1 * gap, 31.5]
      : poses[s.view];
    const w = elapsed * .145;
    const yaw = angle + .053 * Math.sin(w);
    const pitch = tilt + .027 * Math.sin(w * .8);
    const distance = (radius + (!all && !s.only ? 1.1 * gap : 0)) * (1 + .012 * (Math.cos(w * .65) - 1));
    delta.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw);
    look.set(0, y, z + (all ? 0 : gap * offsets[s.view]));
    right.crossVectors(up, delta).normalize();
    if (all && !wide) {
      look.addScaledVector(right, -.019 * distance);
      look.y -= .04 + gap * .11;
    }
    if (all && s.probe !== null && compact) look.y -= short ? (wide ? 1.76 : 2.03) : .75;
    if (framed) {
      look.addScaledVector(right, compact ? 0 : .12 * distance);
      if (compact) look.y -= distance * .105;
    }
    camera.addVectors(look, delta);
    const fit = all ? clamp((wide ? 1.31 : .96) / eye.aspect, 1, 2.85)
      : clamp((wide ? 1.16 : .87) / eye.aspect, 1, 2.35);
    let inset = compact ? 1.15 : canvas.clientHeight < 570 ? 1.12 : 1;
    if (all && !wide) inset += gap * .14 + (short ? .06 : 0);
    if (all && s.probe !== null && compact) inset += short ? .48 : .08;
    if (framed && compact && short) inset += .67;
    if (s.only && s.view === 1) inset += .17;
    return T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(fov / 2)) * fit * inset));
  }

  function update(s: State, gap: number, dt: number, snap: boolean, reduced: boolean): boolean {
    const reset = snap || index !== s.focus || (reduced && moving > 0);
    if (reset) {
      elapsed = 0;
      framed = s.selected !== null;
    }
    else if (s.running && !taken && !reduced) elapsed += dt;
    const fov = pose(s, gap);
    if (reset) {
      moving = reduced || snap || index === -1 ? 0 : .82;
      startFov = eye.fov;
      index = s.focus;
      taken = false;
      dest.copy(camera);
      center.copy(look);
      focus.moveTo(dest, center, moving);
    }
    if (taken) {
      // 自由观察仅跟随被拆开部件的位移，不接管用户设定的角度。
      delta.subVectors(look, previous);
      eye.position.add(delta);
      controls.target.add(delta);
    } else {
      moving = Math.max(0, moving - dt);
      const t = T.MathUtils.smoothstep(moving, 0, .82);
      if (moving > 0) {
        focus.update(dt);
        eye.position.addScaledVector(delta.subVectors(camera, dest), 1 - t);
        controls.target.addScaledVector(delta.subVectors(look, center), 1 - t);
      } else {
        eye.position.copy(camera);
        controls.target.copy(look);
      }
      eye.fov = T.MathUtils.lerp(fov, startFov, t);
      eye.updateProjectionMatrix();
    }
    previous.copy(look);
    internal = true;
    controls.update();
    internal = false;
    eye.updateMatrixWorld();
    return moving > 0;
  }

  function dispose(): void {
    controls.removeEventListener("start", start);
    controls.removeEventListener("change", changed);
    controls.removeEventListener("end", end);
    controls.dispose();
  }
  return { update, dispose };
}
