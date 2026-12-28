import * as T from "three";
import { disposeScene } from "@/shared/threejs/effects/disposeScene";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { createPartHighlight } from "@/shared/threejs/effects/partHighlight";
import { lens } from "@/shared/threejs/effects/lens";
import { buildModel } from "./model";
import { advance, cycle, motion } from "./cycle";
import { createRig } from "./camera";
import { connectOverlays, type Elements } from "./overlays";
import type { State, Action } from "./state";

export interface EngineViewer {
  draw(s: State, reduced: boolean, width: number, height: number, dt: number): void;
  dispose(): void;
}

export function createViewer(renderer: T.WebGLRenderer, eye: T.PerspectiveCamera,
  ui: Elements, dispatch: (action: Action) => void, invalidate: () => void): EngineViewer {
  const scene = new T.Scene(), canvas = renderer.domElement;
  const compact = canvas.clientWidth < 680;
  const model = buildModel(scene, compact);
  const optics = lens(renderer, compact && canvas.width * canvas.height > 640000);
  optics.tune(.89, .185, 1.15);
  const overlay = connectOverlays(eye, ui, model);
  const highlight = createPartHighlight();
  const rig = createRig(eye, canvas, (): void => dispatch({ type: "manual" }), invalidate);
  let previous: State | undefined;
  let p = motion(), m = cycle(74);
  let hover: number | null = null;
  let gap = 0, tour = 0, lastW = 0, lastH = 0, pixels = 0;

  function mark(s?: State): void {
    const id = s?.selected ?? hover;
    if (id == null) highlight.clear();
    else highlight.set(model.meshes[id], s?.selected != null ? "selected" : "hover");
  }
  const unbind = bindPicking<number>(canvas, eye, model,
    (id: number | null): void => dispatch({ type: "pick", id }),
    (id: number | null): void => {
      if (id === hover) return;
      hover = id;
      canvas.style.cursor = id === null ? "grab" : "pointer";
      mark(previous);
      invalidate();
    });

  function draw(s: State, reduced: boolean, w: number, h: number, delta: number): void {
    if (!w || !h) return;
    const dt = T.MathUtils.clamp(delta, 0, .1);
    const resize = w !== lastW || h !== lastH || canvas.height !== pixels;
    if (resize) {
      optics.resize();
      lastW = w;
      lastH = h;
      pixels = canvas.height;
    }
    if (previous?.focus !== s.focus || previous?.selected !== s.selected) {
      tour = 0;
      hover = null;
      canvas.style.cursor = "grab";
      mark(s);
    }
    if (s.throttle !== previous?.throttle) m = cycle(s.throttle);
    const reset = previous?.revision !== s.revision;
    if (reset) p = motion();
    else if (s.running) {
      advance(p, m, dt);
      if (s.tour && (tour += dt) >= 7) {
        tour = 0;
        dispatch({ type: "next" });
      }
    }
    const goal = s.layout === 2 ? s.spread / 100 : 0;
    gap = reduced || reset ? goal : T.MathUtils.damp(gap, goal, 7, dt);
    if (Math.abs(goal - gap) < .0005) gap = goal;
    model.update(s, m, p, gap);
    const moving = rig.update(s, gap, dt, resize, reduced);
    overlay(s, w, h, moving);
    optics.render(scene, eye, 0);
    previous = s;
    if (moving || s.running || gap !== goal) invalidate();
  }

  function dispose(): void {
    unbind();
    rig.dispose();
    highlight.dispose();
    optics.dispose();
    disposeScene(scene);
  }
  return { draw, dispose };
}
