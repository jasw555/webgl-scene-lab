import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import { createPartHighlight } from "@/shared/threejs/effects/partHighlight";
import { createFlowPath } from "@/shared/threejs/effects/flowPath";
import { createTurbine } from "./createTurbine";
import { studioEnvironment } from "./materials";
import { trackOverlays, type Overlays } from "./overlays";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { parts, type PartId } from "./parts";
import type { ViewerState } from "./viewerState";

export interface Viewer {
  update(state: ViewerState, reduced: boolean, width: number, height: number, delta: number): void;
  dispose(): void;
}

export function createViewer(
  scene: T.Scene, camera: T.Camera, canvas: HTMLCanvasElement, ui: Overlays,
  select: (id: PartId | null) => void, invalidate: () => void,
): Viewer {
  const model = createTurbine();
  const environment = studioEnvironment();
  scene.environment = environment;
  function path(): T.Vector3[] {
    const points: T.Vector3[] = [];
    for (const id of ["rotor", "shaft", "gearbox", "coupling", "generator", "converter"] as const) {
      const anchor = model.anchors.get(id);
      if (anchor) points.push(anchor.getWorldPosition(new T.Vector3()));
    }
    points.push(new T.Vector3(2, -1.6, 0), new T.Vector3(1.7, -6, 0));
    return points;
  }
  const assembled = path();
  model.view.setProgress(1);
  const flow = createFlowPath(assembled, path());
  model.view.reset();
  scene.add(model.root, flow.mesh);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 65;
  controls.autoRotateSpeed = 0.525;
  const focus = createCameraFocus(camera.position, controls.target);
  const highlight = createPartHighlight();
  const placeOverlays = trackOverlays(model, camera, ui);
  let previous: ViewerState | undefined;
  let hovered: PartId | null = null;
  let manual = false;
  let aspect = 0;
  let progress = 0;
  let from = 0;
  let time = 0;
  let duration = 0;
  let focusTime = 0;
  const previousAnchor = new T.Vector3();
  const point = new T.Vector3();
  const shift = new T.Vector3();
  const interrupt = (): void => { manual = true; focusTime = 0; focus.cancel(); };
  controls.addEventListener("start", interrupt);
  controls.addEventListener("change", invalidate);
  const unbind = bindPicking(canvas, camera, model, select, (id: PartId | null): void => {
    if (id === hovered) return;
    hovered = id;
    invalidate();
    canvas.style.cursor = id ? "pointer" : "grab";
    if (!previous?.selected) {
      if (id) highlight.set(model.meshes.get(id) ?? [], "hover");
      else highlight.clear();
    }
  });

  function overviewDistance(amount: number): number {
    return Math.max(16.9, 19.4 / aspect) + amount * 3.8;
  }

  function framePart(id: PartId | null, width: number, seconds: number, amount: number): void {
    manual = false;
    focusTime = seconds;
    const target = new T.Vector3(0.45, -0.15 + 1.2 * amount, 0);
    let distance = overviewDistance(amount);
    let yaw = -0.72;
    let elevation = 0.41;
    if (id) {
      model.anchors.get(id)?.getWorldPosition(target);
      previousAnchor.copy(target);
      const narrow = width < 660;
      distance = parts[id].distance * Math.max(1, (narrow ? 1.09 : 1.14) / aspect);
      yaw = id === "converter" ? 0.65 : id === "coupling" || id === "shaft" ? -0.14 : -0.52;
      elevation = id === "yaw" || id === "bedplate" ? -0.24 : 0.33;
      // 沿屏幕右轴预留说明卡的宽度，窄屏将卡片排在部件下方。
      if (narrow) target.y -= distance * 0.081;
      else target.addScaledVector(new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), distance * Math.min(0.18, 0.10 * aspect));
    }
    const position = new T.Vector3().setFromSphericalCoords(distance, Math.PI / 2 - elevation, yaw).add(target);
    focus.moveTo(position, target, seconds);
  }

  function update(state: ViewerState, reduced: boolean, width: number, height: number, dt: number): void {
    const delta = Math.min(dt, 0.1);
    const reset = previous?.revision !== state.revision;
    const resized = aspect !== width / height;
    aspect = width / height;
    const id = state.selected;
    if (state.motion !== previous?.motion || reduced) {
      from = progress;
      time = 0;
      duration = !reduced && state.motion.animate ? Math.sqrt(Math.abs(state.motion.target - from)) * (reset ? 0.72 : 1.12) : 0;
    }
    const lastProgress = progress;
    if (progress !== state.motion.target) {
      time += delta;
      progress = time >= duration ? state.motion.target : T.MathUtils.lerp(from, state.motion.target, T.MathUtils.smoothstep(time, 0, duration));
      model.view.setProgress(progress);
      ui.slider.value = String(Math.round(progress * 100));
      ui.slider.style.setProperty("--progress", ui.slider.value + "%");
    }
    if (reset) {
      model.rotor.rotation.x = -0.25;
      model.gearRotor.rotation.x = 0;
    } else if (state.running) {
      model.rotor.rotation.x += delta * 0.018;
      model.gearRotor.rotation.x += delta * 0.18;
    }
    if (reset || previous?.selected !== id || previous.isolated !== state.isolated || previous.shell !== state.shell || previous.wire !== state.wire) {
      highlight.clear();
      model.show(state.shell, state.wire, state.isolated ? id : null);
      if (id) highlight.set(model.meshes.get(id) ?? [], "selected");
      hovered = null;
      canvas.style.cursor = "grab";
    }
    if (reset || resized || (id && id !== previous?.selected)) {
      framePart(id, width, !previous || reduced || resized ? 0 : 0.72, reset ? 0 : progress);
    } else if (!id && previous?.selected) {
      interrupt();
    }
    if (!manual && !id && !reset && lastProgress !== progress && focusTime <= 0) {
      camera.position.sub(controls.target).setLength(overviewDistance(progress));
      controls.target.y = -0.15 + 1.2 * progress;
      camera.position.add(controls.target);
    }
    focus.update(delta);
    focusTime -= delta;
    if (id && !manual && focusTime <= 0) {
      model.anchors.get(id)?.getWorldPosition(point);
      shift.subVectors(point, previousAnchor).multiplyScalar(0.68);
      controls.target.add(shift);
      camera.position.add(shift);
      previousAnchor.copy(point);
    }
    controls.autoRotate = state.orbit && focusTime <= 0;
    controls.update(delta);
    camera.updateMatrixWorld();
    const fading = flow.update(delta, state.flow && !state.isolated, state.running, reduced, progress);
    if (state.running || state.orbit || focusTime > 0 || progress !== state.motion.target || fading) invalidate();
    placeOverlays(id, width, height);
    previous = state;
  }

  function dispose(): void {
    unbind();
    controls.removeEventListener("start", interrupt);
    controls.removeEventListener("change", invalidate);
    controls.dispose();
    scene.remove(model.root, flow.mesh);
    scene.environment = null;
    environment.dispose();
    flow.dispose();
    highlight.dispose();
    model.dispose();
  }
  return { update, dispose };
}
