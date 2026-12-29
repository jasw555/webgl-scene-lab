import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { disposeScene } from "../effects/disposeScene";
import { createCameraFocus } from "../effects/cameraFocus";
import { lens } from "../effects/lens";
import { bindSelection, locationOf, type Overlay } from "./selection";
import type { Pose, SceneOptions, State, Target } from "./types";

export interface Viewer<Values> {
  targets: Target[];
  choose(id: number | null): void;
  view(id: number): void;
  toggle(): void;
  reset(): void;
  seek(t: number): void;
  update(patch: Partial<Values>, view?: number, time?: number): void;
  dispose(): void;
}

export function initialState<Values extends Record<string, number>>(
  options: SceneOptions<Values>, paused: boolean,
): State<Values> {
  return { view: 0, t: options.start ?? options.timeline?.min ?? 0, selected: null, paused, values: { ...options.initial } };
}

export function clockText(time: number): string {
  return [Math.floor(time / 60), Math.floor(time % 60)].map((v: number): string => String(v).padStart(2, "0")).join(":");
}

export function createViewer<Values extends Record<string, number>>(
  host: HTMLElement, options: SceneOptions<Values>, overlay: Overlay | null, sync: (s: State<Values>) => void,
  slider: HTMLInputElement | null, timeLabel: HTMLOutputElement | null,
): Viewer<Values> {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = (): boolean => motion.matches;
  const state = initialState(options, reduced());
  const { timeline } = options;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, options.near ?? .03, options.far ?? 1600);
  const compact = host.clientWidth < 700;
  const renderer = new T.WebGLRenderer({ antialias: !options.lens, powerPreference: "high-performance" });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-label", options.title + "三维场景");
  host.append(canvas);
  const orbit = new OrbitControls(cam, canvas);
  orbit.minDistance = options.minDistance ?? .2;
  orbit.maxDistance = cam.far * .88;
  const focus = createCameraFocus(cam.position, orbit.target);
  let pending = 0, previous = 0, disposed = false, manual = false, internal = false;
  let startMove = false, elapsed = 1, startFov = cam.fov;
  const seconds = .78;
  function invalidate(): void {
    if (!disposed && !pending) pending = requestAnimationFrame(draw);
  }
  function report(): void {
    sync({ ...state, values: { ...state.values } });
    invalidate();
  }
  const model = options.create({ renderer, canvas, scene, cam, compact, reduced, invalidate });
  const optics = options.lens ? lens(renderer, compact) : null;
  const selection = bindSelection(model, canvas, cam, overlay, choose, invalidate);
  function direct(): void {
    manual = false;
    startMove = !reduced();
    elapsed = seconds;
    focus.cancel();
  }
  function choose(id: number | null): void {
    if (id !== null) {
      const target = model.targets[id];
      if (target.view !== undefined) {
        state.view = target.view;
        options.onView?.(state.view, state.values);
      }
      Object.assign(state.values, target.set);
      direct();
    } else if (state.selected !== null) {
      manual = true;
      focus.cancel();
      elapsed = seconds;
    }
    state.selected = id;
    selection.highlight(id);
    report();
  }
  function view(id: number): void {
    state.view = id;
    state.selected = null;
    options.onView?.(id, state.values);
    selection.highlight(null);
    direct();
    report();
  }
  function update(patch: Partial<Values>, nextView?: number, time?: number): void {
    Object.assign(state.values, patch);
    if (time !== undefined) state.t = time;
    if (nextView !== undefined && (state.view !== nextView || state.selected !== null || manual || time !== undefined)) {
      view(nextView);
    } else report();
  }

  const aim = new T.Vector3(), eye = new T.Vector3(), destination = new T.Vector3(), delta = new T.Vector3();
  function position(pose: Pose, dt: number): void {
    const target = state.selected === null ? null : model.targets[state.selected];
    const [x, y, z, yaw, pitch, radius, degrees] = target
      ? target.pose?.(state) ?? [...locationOf(target), .62, .32, target.radius, 41] : pose;
    const fit = T.MathUtils.clamp(1.18 / cam.aspect, 1, 1.96);
    const fov = Math.min(87, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(degrees / 2)) * fit)));
    aim.set(x, y, z);
    eye.setFromSphericalCoords(radius, Math.PI / 2 - pitch, yaw).add(aim);
    if (startMove) {
      startMove = false;
      elapsed = 0;
      startFov = cam.fov;
      destination.copy(aim);
      focus.moveTo(eye, aim, seconds);
    }
    elapsed = reduced() ? seconds : Math.min(seconds, elapsed + dt);
    if (elapsed < seconds) {
      const progress = T.MathUtils.smoothstep(elapsed, 0, seconds);
      focus.update(dt);
      // 跟拍时，叠加目标在过渡期间的位移，避免机位在运动结束时跳变。
      delta.subVectors(aim, destination).multiplyScalar(progress);
      cam.position.add(delta);
      orbit.target.add(delta);
      cam.fov = T.MathUtils.lerp(startFov, fov, progress);
    } else {
      cam.position.copy(eye);
      orbit.target.copy(aim);
      cam.fov = fov;
    }
    cam.updateProjectionMatrix();
    internal = true;
    orbit.update();
    internal = false;
    cam.updateMatrixWorld();
  }

  function draw(now: number): void {
    pending = 0;
    const dt = previous ? Math.min(.1, (now - previous) / 1000) : 0;
    previous = now;
    if (!state.paused) {
      state.t += dt * (timeline?.rate ?? 1);
      if (timeline && state.t >= timeline.max) state.t = timeline.min + state.t - timeline.max;
    }
    if (slider && timeLabel) {
      slider.value = String(state.t);
      timeLabel.value = clockText(state.t);
      slider.setAttribute("aria-valuetext", timeLabel.value);
    }
    const pose = model.camera(state);
    if (!manual) position(pose, dt);
    model.frame(state, state.paused ? 0 : dt);
    // 跳转时间轴时，移动设备会在本帧变更世界坐标。同步跟拍镜头并保持镜头方向。
    const part = state.selected === null ? undefined : model.targets[state.selected];
    if (!manual && part && !part.pose && typeof part.at === "function") {
      delta.fromArray(part.at()).sub(aim).multiplyScalar(T.MathUtils.smoothstep(elapsed, 0, seconds));
      orbit.target.add(delta);
      cam.position.add(delta);
      cam.updateMatrixWorld();
    }
    model.beforeRender?.();
    if (optics && options.lens) {
      const light = model.settings;
      if (light) optics.tune(light.exposure, light.bloom, light.ao);
      else optics.tune(...options.lens);
      optics.render(scene, cam, 0);
    } else renderer.render(scene, cam);
    selection.update(state.selected);
    if (!state.paused || elapsed < seconds) invalidate();
    else previous = 0;
  }

  function resize(): void {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75, Math.sqrt(2650000 / (w*h))));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    model.resize?.();
    optics?.resize();
    invalidate();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const cardObserver = new ResizeObserver(invalidate);
  if (overlay) cardObserver.observe(overlay.card);
  if (overlay?.bottom) cardObserver.observe(overlay.bottom);
  function interrupt(): void {
    if (internal) return;
    manual = true;
    elapsed = seconds;
    focus.cancel();
    invalidate();
  }
  function preference(): void {
    if (reduced()) { state.paused = true; report(); }
  }
  orbit.addEventListener("change", interrupt);
  motion.addEventListener("change", preference);
  resize();
  report();
  return {
    targets: model.targets, choose, view, update,
    toggle(): void { state.paused = !state.paused; previous = 0; report(); },
    reset(): void {
      Object.assign(state, initialState(options, reduced()));
      selection.highlight(null);
      previous = 0;
      direct();
      report();
    },
    seek(t: number): void { state.t = t; invalidate(); },
    dispose(): void {
      disposed = true;
      cancelAnimationFrame(pending);
      motion.removeEventListener("change", preference);
      observer.disconnect();
      cardObserver.disconnect();
      orbit.removeEventListener("change", interrupt);
      orbit.dispose();
      selection.dispose();
      model.dispose?.();
      optics?.dispose();
      disposeScene(scene);
      renderer.dispose();
      canvas.remove();
      renderer.forceContextLoss();
    },
  };
}
