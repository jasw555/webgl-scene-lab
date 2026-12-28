import { PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import { ROWS, ROW_GAP, PANEL_Y, panels } from "./mission";
import type { PatrolState } from "./state";

interface Rig {
  update(state: PatrolState, previous: PatrolState | undefined, reduced: boolean, width: number, height: number, dt: number): boolean;
  dispose(): void;
}

export function createRig(camera: PerspectiveCamera, canvas: HTMLCanvasElement, position: Vector3,
  manual: () => void, invalidate: () => void): Rig {
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 1.7;
  controls.maxDistance = 110;
  controls.maxPolarAngle = Math.PI * .485;
  const focus = createCameraFocus(camera.position, controls.target);
  const last = new Vector3(), origin = new Vector3(), shift = new Vector3();
  let remaining = 0, aspect = 0, gesture = false, updating = false;
  const seconds = .78;

  function start(): void { gesture = true; }
  function end(): void { gesture = false; }
  function changed(): void {
    if (updating) return;
    if (gesture) {
      gesture = false;
      focus.cancel();
      remaining = 0;
      manual();
    }
    invalidate();
  }
  controls.addEventListener("start", start);
  controls.addEventListener("end", end);
  controls.addEventListener("change", changed);

  function frame({ view, selected }: PatrolState, narrow: boolean, instant: boolean, height: number): void {
    const eye = new Vector3(), target = new Vector3();
    if (view === "overview") {
      target.set(0, 0, -ROW_GAP * (ROWS - 1) * .5);
      const zoom = Math.max(1, .94 / aspect);
      eye.set(2 * zoom, 38 * zoom, target.z + 19 * zoom);
    } else if (view === "follow") {
      const zoom = Math.max(height < 510 ? 1.41 : 1.19, .9 / aspect);
      eye.set(position.x + 4.25 * zoom, position.y - .72, position.z + 9.45 * zoom);
      target.set(position.x - .28, (position.y + PANEL_Y) * .5 + (height < 510 ? -.28 : .31), position.z - .3);
    } else {
      const air = selected === "aircraft";
      if (typeof selected === "number") target.set(panels[selected].x, PANEL_Y, panels[selected].z);
      else target.copy(position);
      const offset = air ? new Vector3(2.68, 1.37, 4.92) : new Vector3(-.45, 3.8, 2.72);
      offset.multiplyScalar(Math.max(narrow ? 1.38 : 1, .97 / aspect));
      if (narrow) {
        const right = new Vector3(offset.z, 0, -offset.x).normalize();
        const up = new Vector3().crossVectors(offset, right).normalize();
        target.addScaledVector(up, -.17 * offset.length());
      } else target.addScaledVector(new Vector3(offset.z, 0, -offset.x).normalize(), .187 * offset.length());
      eye.addVectors(target, offset);
    }
    origin.copy(position);
    remaining = instant ? 0 : seconds;
    focus.moveTo(eye, target, remaining);
  }

  function update(s: PatrolState, previous: PatrolState | undefined, reduced: boolean, w: number, h: number, dt: number): boolean {
    const resized = aspect !== w / h;
    aspect = w / h;
    const tracking = s.view === "follow" || (s.view === "focus" && s.selected === "aircraft");
    const snap = !previous || resized || reduced || (s.seek !== previous.seek && s.view === previous.view);
    const moved = !previous || resized || s.view !== previous.view || s.selected !== previous.selected;
    if (s.view === "manual") {
      focus.cancel();
      remaining = 0;
    } else if (moved || (reduced && remaining > 0) || (tracking && s.seek !== previous?.seek)) {
      frame(s, w < 640, snap, h);
    }
    const transitioning = remaining > 0;
    focus.update(dt);
    remaining = Math.max(0, remaining - dt);
    if (tracking && (transitioning || (!moved && s.seek === previous?.seek))) {
      // 聚焦时补偿飞机相对于动画起点的位移，跟拍稳定后仅叠加逐帧增量。
      shift.subVectors(position, transitioning ? origin : last);
      if (transitioning) shift.multiplyScalar(1 - remaining / seconds);
      controls.target.add(shift);
      camera.position.add(shift);
    }
    last.copy(position);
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
