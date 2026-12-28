import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import { createPartHighlight } from "@/shared/threejs/effects/partHighlight";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { createWarehouse } from "./warehouse";
import { connectOverlays, type OverlayRefs } from "./overlays";
import { advance, createTransport, sampleTransport, transfer } from "./transport";
import { sites, type SiteId } from "./sites";
import type { Handlers, ViewerState } from "./state";

export interface Viewer {
  draw(state: ViewerState, reduced: boolean, width: number, height: number, delta: number): void;
  dispose(): void;
}

export function createViewer(
  source: T.Group, scene: T.Scene, camera: T.Camera, canvas: HTMLCanvasElement,
  ui: OverlayRefs, handlers: Handlers, invalidate: () => void,
): Viewer {
  const model = createWarehouse(source);
  scene.add(model.root);
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 3.5;
  controls.maxDistance = 135;
  controls.maxPolarAngle = Math.PI * 0.475;
  const focus = createCameraFocus(camera.position, controls.target);
  const highlight = createPartHighlight();
  const track = connectOverlays(model, camera, ui);
  let previous: ViewerState | undefined;
  let vehicle = createTransport();
  let seconds = 0;
  let remaining = 0;
  let aspect = 0;
  let hovered: SiteId | null = null;
  const last = new T.Vector3();
  const position = new T.Vector3();
  const deltaPosition = new T.Vector3();
  const origin = new T.Vector3();
  const lateralOffset = (x: number): number => -3.8 * Math.sin(x * 0.21);
  let gesture = false;
  let updating = false;
  const start = (): void => { gesture = true; };
  const end = (): void => { gesture = false; };
  const change = (): void => {
    if (updating) return;
    if (gesture) {
      focus.cancel();
      remaining = 0;
      handlers.manual();
      gesture = false;
    }
    invalidate();
  };
  controls.addEventListener("start", start);
  controls.addEventListener("change", change);
  controls.addEventListener("end", end);
  const unbind = bindPicking(canvas, camera, model, handlers.select, (id: SiteId | null): void => {
    if (hovered === id) return;
    hovered = id;
    canvas.style.cursor = id ? "pointer" : "grab";
    if (!previous?.selected) {
      if (id) highlight.set(model.members.get(id) ?? [], "hover");
      else highlight.clear();
      invalidate();
    }
  });

  function frame(state: ViewerState, width: number, instant: boolean): void {
    const target = new T.Vector3(0.2, 0.45, -0.4);
    const portrait = aspect < 0.94;
    const offset = new T.Vector3();
    const subject = state.mode === "follow" ? "agv" : state.selected;
    if (state.mode === "top") {
      offset.set(portrait ? 0.02 : 0, portrait ? Math.max(67, 38 / aspect) : Math.max(51, 59 / aspect), portrait ? 0 : 0.02);
    } else if (subject && (state.mode === "focus" || state.mode === "follow")) {
      model.anchors.get(subject)?.getWorldPosition(target);
      offset.set(...sites[subject].offset);
      if (subject === "agv") {
        offset.x = lateralOffset(position.x);
        if (state.mode === "focus") offset.multiplyScalar(1.85);
      }
      if (width < 640) {
        offset.multiplyScalar(Math.max(1.14, 1 / aspect));
        target.y -= offset.length() * 0.055;
      } else if (state.selected) {
        const right = new T.Vector3(offset.z, 0, -offset.x).normalize();
        target.addScaledVector(right, 0.115 * offset.length());
      }
    } else {
      const distance = portrait ? Math.max(68, 43 / aspect) : Math.max(58, 75 / aspect);
      if (!portrait) target.set(1.65, 0.5, 1.8);
      offset.setFromSphericalCoords(distance, portrait ? 0.70 : 0.9, portrait ? 1.43 : 0.65);
    }
    origin.copy(position);
    remaining = instant ? 0 : 0.78;
    focus.moveTo(offset.add(target), target, remaining);
  }

  function draw(state: ViewerState, reduced: boolean, width: number, height: number, dt: number): void {
    const delta = Math.min(dt, 0.12);
    const reset = previous?.revision !== state.revision;
    const resized = aspect !== width / height;
    aspect = width / height;
    const phase = vehicle.phase;
    if (reset) {
      vehicle = createTransport();
      seconds = 0;
    } else if (previous?.command !== state.command) transfer(vehicle);
    if (state.running && !reset) {
      const step = delta * state.speed;
      advance(vehicle, step, state.automatic);
      seconds += step;
    }
    if (phase !== vehicle.phase || reset) handlers.phase(vehicle.phase);
    const pose = sampleTransport(vehicle);
    model.update(pose, seconds);
    position.set(pose.x, 0, pose.z);
    if (reset || previous?.day !== state.day || previous.selected !== state.selected) {
      highlight.clear();
      model.setDay(state.day);
      if (state.selected) highlight.set(model.members.get(state.selected) ?? [], "selected");
      hovered = null;
      canvas.style.cursor = "grab";
    }

    if (state.mode === "manual") {
      focus.cancel();
      remaining = 0;
    } else if (reset || resized || state.mode !== previous?.mode || state.selected !== previous.selected) {
      frame(state, width, !previous || reduced || resized);
    }
    const transitioning = remaining > 0;
    focus.update(delta);
    remaining = Math.max(0, remaining - delta);
    if (state.mode === "follow") {
      // 朝向通道内侧取景。横向偏移随车位连续变化，避开货架，同时消除车头过弯时的急转。
      const base = transitioning ? origin : last;
      deltaPosition.subVectors(position, base);
      if (transitioning) deltaPosition.multiplyScalar(1 - remaining / 0.78);
      else if (previous?.mode !== "follow" || resized) deltaPosition.setScalar(0);
      controls.target.add(deltaPosition);
      camera.position.add(deltaPosition);
      if (transitioning || (previous?.mode === "follow" && !resized)) {
        const scale = width < 640 ? Math.max(1.14, 1 / aspect) : 1;
        camera.position.x += (lateralOffset(position.x) - lateralOffset(base.x)) * scale * (1 - remaining / 0.78);
      }
    }
    last.copy(position);
    updating = true;
    controls.update();
    updating = false;
    camera.updateMatrixWorld();
    track(state.selected, width, height);
    previous = state;
    if (state.running || remaining > 0) invalidate();
  }

  function dispose(): void {
    unbind();
    controls.removeEventListener("start", start);
    controls.removeEventListener("end", end);
    controls.removeEventListener("change", change);
    controls.dispose();
    highlight.dispose();
    scene.remove(model.root);
    model.dispose();
  }
  return { draw, dispose };
}
