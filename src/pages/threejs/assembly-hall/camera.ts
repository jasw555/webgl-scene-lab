import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import type { Device } from "./production";
import type { Cycle } from "./cycle";
import type { State } from "./state";

interface Shot {
  eye: T.Vector3Tuple;
  look: T.Vector3Tuple;
  fov: number;
}

const shots: Shot[] = [
  { eye: [14.6, 3.12, 5.5], look: [8.89, 1.55, 0], fov: 36 },
  { eye: [-5.26, 3.12, 13.65], look: [-9, 1.73, 9.06], fov: 38 },
  { eye: [4.21, 4.67, 14.76], look: [0, 1.42, 8.86], fov: 39 },
  { eye: [-5.03, 4.23, 6.86], look: [-9.64, 1.03, 2.3], fov: 43 },
  { eye: [8.86, 2.035, .285], look: [9.65, 1.664, .035], fov: 70 },
  { eye: [4.08, 1.22, 4.36], look: [.37, .96, .21], fov: 35 },
  { eye: [12.38, 4.95, 4.62], look: [9, 1.59, 0], fov: 42 },
];

export interface Rig {
  target: T.Vector3;
  update(s: State, device: Device | undefined, c: Cycle, dt: number, reduced: boolean, resize: boolean): boolean;
  dispose(): void;
}

export function createRig(eye: T.PerspectiveCamera, canvas: HTMLCanvasElement, manual: () => void, invalidate: () => void): Rig {
  const controls = new OrbitControls(eye, canvas);
  controls.enablePan = false;
  controls.rotateSpeed = .62;
  controls.zoomSpeed = .78;
  const focus = createCameraFocus(eye.position, controls.target);
  const camera = new T.Vector3(), look = new T.Vector3(), previous = new T.Vector3();
  const destination = new T.Vector3(), shift = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let moving = 0, index = -1, elapsed = 0, view = -1, startFov = 0;
  let taken = false, internal = false, gesture = false, last = "";
  function start(): void { gesture = true; }
  function end(): void { gesture = false; }
  function changed(): void {
    if (internal) return;
    if (gesture) {
      taken = true;
      gesture = false;
      focus.cancel();
      moving = 0;
      manual();
    }
    invalidate();
  }
  controls.addEventListener("start", start);
  controls.addEventListener("change", changed);
  controls.addEventListener("end", end);

  function pose(s: State, device: Device | undefined, c: Cycle, narrow: boolean): number {
    const shot = shots[s.view];
    let fov = shot.fov;
    if (device) {
      device.point.getWorldPosition(look);
      const sign = device.side;
      const lift = device.id.startsWith("L") || device.id.startsWith("C");
      const yaw = device.id === "D01" ? .8 : lift ? .46 : .7;
      const delta = camera.set(Math.sin(yaw), lift ? .008 : .35, Math.cos(yaw) * sign).normalize();
      if (device.id === "D01") look.set(-9.88, 1.51, 2.72);
      if (device.id.startsWith("F")) delta.set(.65, .32, 1).normalize();
      const distance = device.radius;
      const right = new T.Vector3().crossVectors(up, delta).normalize();
      look.addScaledVector(right, narrow ? 0 : .145 * distance);
      look.y -= (narrow ? .12 : .04) * distance;
      camera.multiplyScalar(distance).add(look);
      fov = 41;
    } else {
      look.set(...shot.look);
      camera.set(...shot.eye);
      if (s.view === 4) {
        camera.x += c.travel;
        look.x += c.travel;
        camera.z += .095 * Math.sin(elapsed * .24);
      } else {
        camera.sub(look).applyAxisAngle(up, Math.sin(elapsed * .158) * (s.tour ? .19 : .059)).add(look);
        camera.y += .17 * Math.sin(elapsed * .143);
      }
    }
    const factor = Math.max(1, Math.min(2.48, (narrow ? 1.21 : 1.55) / eye.aspect));
    return T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(fov / 2)) * (s.view === 4 && !device ? Math.min(1.48, factor) : factor)));
  }

  function update(s: State, device: Device | undefined, c: Cycle, dt: number, reduced: boolean, resize: boolean): boolean {
    const reset = index !== s.focus || resize || (reduced && moving > 0);
    if (reset) elapsed = 0;
    else if (s.running && !reduced && !taken) elapsed += dt;
    const fov = pose(s, device, c, canvas.clientWidth < 680);
    const cabin = s.view === 4 && !device;
    if (reset) {
      const cut = view !== s.view || view === 4 || last !== (device?.id ?? "") && controls.target.distanceTo(look) > 10;
      moving = cut || reduced || resize ? 0 : .83;
      startFov = eye.fov;
      taken = false;
      index = s.focus;
      view = s.view;
      last = device?.id ?? "";
      destination.copy(look);
      focus.moveTo(camera, look, moving);
    }
    if (!taken) {
      focus.update(dt);
      moving = Math.max(0, moving - dt);
      if (!moving) {
        eye.position.copy(camera);
        controls.target.copy(look);
      } else {
        // 聚焦滑轨上的机器人或随车部件时，补偿过渡期间对象产生的位移。
        shift.subVectors(look, destination).multiplyScalar(1 - T.MathUtils.smoothstep(moving, 0, .83));
        eye.position.add(shift);
        controls.target.add(shift);
      }
      eye.fov = T.MathUtils.lerp(fov, startFov, T.MathUtils.smoothstep(moving, 0, .83));
      eye.updateProjectionMatrix();
    } else if (device || cabin) {
      previous.sub(look);
      eye.position.sub(previous);
      controls.target.sub(previous);
    }
    previous.copy(look);
    controls.minDistance = cabin ? .58 : 1.35;
    controls.maxDistance = cabin ? 1.05 : 16;
    controls.minPolarAngle = cabin ? .73 : .3;
    controls.maxPolarAngle = cabin ? 1.75 : 1.65;
    internal = true;
    controls.update();
    internal = false;
    if (!cabin) {
      eye.position.y = T.MathUtils.clamp(eye.position.y, .24, 8.1);
      eye.position.z = T.MathUtils.clamp(eye.position.z, -12.3, 19.3);
      eye.lookAt(controls.target);
    }
    eye.updateMatrixWorld();
    return moving > 0;
  }
  function dispose(): void {
    controls.removeEventListener("start", start);
    controls.removeEventListener("change", changed);
    controls.removeEventListener("end", end);
    controls.dispose();
  }
  return { target: controls.target, update, dispose };
}
