import { Cartesian3, Matrix4, PerspectiveFrustum, type Viewer } from "cesium";
import type { FarmView, OffshoreSnapshot } from "@/shared/utils/offshoreLink";
import { direction, inverse, world } from "./frame";
import { station, units } from "./layout";

interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  range: number;
}

export interface FarmCamera {
  focus(view: FarmView, unit: number, animate: boolean): void;
  frame(seconds: number, playing: boolean): boolean;
  drag(dx: number, dy: number): void;
  zoom(factor: number): void;
  range(): number;
  manual(): boolean;
}

function preset(view: FarmView, unit: number, aspect: number): Pose {
  const { x, y } = units[unit - 1];
  const fit = Math.max(1, .87 / aspect);
  const wide = Math.max(1, 1.32 / aspect);
  switch (view) {
    case "near": return { x: x + 2, y, z: 45, yaw: .69, pitch: .239, range: 173.4 * fit };
    case "field": return { x: 14, y: 207, z: 29, yaw: .447, pitch: .74, range: 1320 * wide };
    case "grid": return { x: 0, y: 145, z: -9, yaw: .231, pitch: 1.04, range: 1320 * wide };
    case "station": return { x: station.x, y: station.y, z: 20, yaw: .57, pitch: .29, range: 102 * fit };
    case "orbit": return { x, y, z: 56, yaw: 1.22, pitch: .089, range: 39 * fit };
  }
}

/** 轨道插值与拆解场景采用相同的最短角和缓入缓出。局部坐标始终使用米，避免对地固坐标直接做旋转。 */
export function createFarmCamera(viewer: Viewer, saved: OffshoreSnapshot | null): FarmCamera {
  const { camera, canvas, scene } = viewer;
  const aspect = (): number => Math.max(.32, canvas.clientWidth / Math.max(canvas.clientHeight, 1));
  let ratio = aspect();
  let view: FarmView = saved?.view ?? "near";
  let unit = saved?.unit ?? 3;
  let pose = preset(view, unit, ratio);
  let transition: { from: Pose; to: Pose; elapsed: number } | null = null;
  let manual = false;

  function apply(): void {
    const { x, y, z, yaw, pitch, range } = pose;
    const sx = Math.sin(yaw);
    const cy = Math.cos(yaw);
    const h = Math.cos(pitch);
    const v = Math.sin(pitch);
    if (camera.frustum instanceof PerspectiveFrustum) {
      camera.frustum.fov = 2 * Math.atan(Math.tan(21 * Math.PI / 180) * Math.max(1, ratio));
      camera.frustum.near = .5;
    }
    camera.setView({
      destination: world(x + sx * h * range, y - cy * h * range, z + v * range),
      orientation: { direction: direction(-sx * h, cy * h, -v), up: direction(-sx * v, cy * v, h) },
    });
    scene.requestRender();
  }

  if (saved) {
    const destination = new Cartesian3(...saved.position);
    const eye = Matrix4.multiplyByPoint(inverse, destination, new Cartesian3());
    if (Cartesian3.magnitude(eye) <= 7000 && eye.z > 0) {
      camera.setView({ destination, orientation: { heading: saved.heading, pitch: saved.pitch, roll: saved.roll } });
      const d = Matrix4.multiplyByPointAsVector(inverse, camera.directionWC, new Cartesian3());
      const center = Cartesian3.add(eye, Cartesian3.multiplyByScalar(d, saved.range, new Cartesian3()), new Cartesian3());
      pose = { ...pose, x: center.x, y: center.y, z: center.z, range: saved.range,
        yaw: Math.atan2(-d.x, d.y), pitch: Math.asin(-d.z) };
      manual = saved.manual;
    }
  }
  apply();

  function focus(next: FarmView, id: number, animate: boolean): void {
    view = next;
    unit = id;
    manual = false;
    const to = preset(view, unit, ratio);
    const angle = to.yaw - pose.yaw;
    to.yaw = pose.yaw + Math.atan2(Math.sin(angle), Math.cos(angle));
    transition = animate ? { from: pose, to, elapsed: 0 } : null;
    if (!animate) { pose = to; apply(); }
    scene.requestRender();
  }

  function frame(seconds: number, playing: boolean): boolean {
    if (ratio !== aspect()) {
      ratio = aspect();
      if (!manual) focus(view, unit, false);
      else apply();
    }
    if (transition) {
      const { from, to } = transition;
      transition.elapsed += seconds;
      const f = Math.min(1, transition.elapsed / .95);
      const t = f * f * (3 - 2 * f);
      const lerp = (k: keyof Pose): number => from[k] + (to[k] - from[k]) * t;
      pose = { x: lerp("x"), y: lerp("y"), z: lerp("z"), yaw: lerp("yaw"), pitch: lerp("pitch"), range: lerp("range") };
      if (f >= 1) transition = null;
    } else if (playing && !manual && view === "orbit") pose.yaw += seconds * .18;
    else return false;
    apply();
    return true;
  }

  function move(yaw: number, pitch: number, range: number): void {
    transition = null;
    manual = true;
    pose.yaw = yaw;
    pose.range = Math.max(22, Math.min(5500, range));
    pose.pitch = Math.min(1.48, Math.max(.018, Math.asin(Math.min(1, Math.max(0, 6 - pose.z) / pose.range)), pitch));
    apply();
  }

  return {
    focus, frame, range: (): number => pose.range, manual: (): boolean => manual,
    drag: (dx: number, dy: number): void => move(pose.yaw - dx * .006, pose.pitch + dy * .005, pose.range),
    zoom: (factor: number): void => move(pose.yaw, pose.pitch, pose.range * factor),
  };
}
