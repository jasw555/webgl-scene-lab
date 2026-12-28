import * as T from "three";
import { disposeScene } from "@/shared/threejs/effects/disposeScene";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { Fabric } from "../../../shared/threejs/effects/fabric.ts";
import { district } from "./district";
import { house } from "./station";
import { detention } from "./rain";
import { pipeGallery } from "./pipes";
import { sample, type Context, type Frame } from "./network";
import { lens } from "../../../shared/threejs/effects/lens.ts";
import { illuminate } from "./lights";
import { createRig } from "./camera";
import { createTargets } from "./targets";
import { createTracker } from "./trace";
import { connectOverlays, type Elements } from "./overlays";
import type { Action, State, Target } from "./state";

export interface PipeViewer {
  draw(state: State, reduced: boolean, width: number, height: number, dt: number): void;
  dispose(): void;
}

export function createViewer(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera,
  ui: Elements, dispatch: (action: Action) => void, invalidate: () => void): PipeViewer {
  const canvas = renderer.domElement;
  const scene = new T.Scene();
  const compact = canvas.clientWidth < 700;
  const ctx: Context = { scene, fabric: new Fabric(), pixels: { value: canvas.height } };
  illuminate(ctx, renderer, compact);
  const city = district(ctx), pump = house(ctx), pool = detention(ctx), pipes = pipeGallery(ctx);
  const targets = createTargets(city.root, pump.root, pool.basin, pipes);
  const tracker = createTracker(scene);
  const optics = lens(renderer, compact);
  const overlay = connectOverlays(camera, ui);
  let time = 0, lift = 0, tour = 0, fade = 0;
  let lastW = 0, lastH = 0;
  let previous: State | undefined;
  let hover: Target | null = null;
  const rig = createRig(camera, canvas, (): void => {
    fade = 0;
    dispatch({ type: "manual" });
  }, invalidate);

  const unbind = bindPicking<Target>(canvas, camera, targets,
    (id: Target | null): void => dispatch({ type: "pick", id }),
    (id: Target | null): void => {
      if (id === hover) return;
      hover = id;
      canvas.style.cursor = id === null ? "grab" : "pointer";
      if (previous) targets.mark(previous, id);
      invalidate();
    });

  function updateScene(s: State, dt: number, reduced: boolean, reset: boolean, refocus: boolean): boolean {
    const goal = s.view === 1 ? 0 : s.lift;
    lift = reset || reduced || s.view > 1 ? goal : T.MathUtils.damp(lift, goal, 5, dt);
    if (Math.abs(lift - goal) < .012) lift = goal;
    const frame: Frame = { ...s, t: time };
    const metrics = sample(frame);
    city.root.visible = s.view <= 1;
    pump.root.visible = s.view === 0 || s.view === 3;
    pool.basin.visible = s.view === 0 || s.view === 4;
    city.update(time, lift, s.view === 1);
    pump.update(frame, metrics);
    pool.update(frame, metrics);
    if (refocus) {
      hover = null;
      canvas.style.cursor = "grab";
    }
    pipes.update(frame, metrics, lift, typeof hover === "number" ? hover : null);
    tracker.update(frame, lift, dt, s.running, reduced);
    if (refocus) targets.refresh(s);
    if (refocus || s.popup !== previous?.popup) targets.mark(s, hover);
    overlay(s, metrics, lastW, lastH, fade > .34);
    return lift !== goal;
  }

  function draw(s: State, reduced: boolean, width: number, height: number, delta: number): void {
    if (!width || !height) return;
    const dt = Math.min(.12, Math.max(0, delta));
    const resized = lastW !== width || lastH !== height || ctx.pixels.value !== canvas.height;
    const reset = !previous || s.revision !== previous.revision;
    const refocus = reset || previous?.focus !== s.focus;
    if (resized) {
      lastW = width;
      lastH = height;
      ctx.pixels.value = canvas.height;
      optics.resize();
    }
    const cut = previous && s.view !== previous.view &&
      ((s.view <= 1) !== (previous.view <= 1) || (s.view >= 3 && previous.view >= 3));
    if (reduced || resized) fade = 0;
    else if (refocus) fade = cut && optics.hold() ? 1 : 0;
    if (refocus) tour = 0;
    if (reset) time = 0;
    else if (s.running) {
      time += dt;
      if (s.tour && (tour += dt) >= 7.5) {
        tour = 0;
        dispatch({ type: "next" });
      }
    }
    const moving = rig.update(s, width, height, dt, resized || !!cut, reduced);
    const lifting = updateScene(s, dt, reduced, reset, refocus);
    fade = Math.max(0, fade - dt / .66);
    optics.render(scene, camera, T.MathUtils.smoothstep(fade, 0, 1));
    previous = s;
    if (s.running || moving || lifting || fade > 0) invalidate();
  }

  function dispose(): void {
    unbind();
    rig.dispose();
    targets.dispose();
    tracker.dispose();
    optics.dispose();
    disposeScene(scene);
  }
  return { draw, dispose };
}
