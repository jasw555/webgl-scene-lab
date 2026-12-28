import * as T from "three";
import { Fabric } from "@/shared/threejs/effects/fabric";
import { disposeScene } from "@/shared/threejs/effects/disposeScene";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { lens } from "@/shared/threejs/effects/lens";
import { hall } from "./hall";
import { chassis, chip, type Chassis, type Chip } from "./hardware";
import { compute, type Frame } from "./model";
import { illuminate } from "./lights";
import { createRig } from "./camera";
import { createTargets } from "./targets";
import { connectOverlays, type Elements } from "./overlays";
import type { State, Action, Target } from "./state";

export interface CoreViewer {
  draw(state: State, reduced: boolean, width: number, height: number, dt: number): void;
  dispose(): void;
}

export function createViewer(renderer: T.WebGLRenderer, eye: T.PerspectiveCamera,
  ui: Elements, dispatch: (action: Action) => void, invalidate: () => void): CoreViewer {
  const canvas = renderer.domElement;
  const scene = new T.Scene();
  const compact = canvas.clientWidth < 700;
  const ctx = { scene, fabric: new Fabric(), pixels: { value: canvas.height } };
  const lighting = illuminate(scene, renderer, compact);
  const room = hall(ctx);
  const targets = createTargets(scene);
  const optics = lens(renderer, compact);
  const overlay = connectOverlays(eye, ui, targets.anchor);
  let server: Chassis | undefined, die: Chip | undefined;
  let time = 0, tour = 0, fade = 0, opening = 0;
  let lastW = 0, lastH = 0;
  let previous: State | undefined;
  let hover: Target | null = null;
  const rig = createRig(eye, canvas, (): void => {
    fade = 0;
    dispatch({ type: "manual" });
  }, invalidate);
  const unbind = bindPicking<Target>(canvas, eye, targets,
    (target: Target | null): void => { if (fade < .35) dispatch({ type: "pick", target }); },
    (target: Target | null): void => {
      if (hover?.kind === target?.kind && hover?.index === target?.index) return;
      hover = target;
      canvas.style.cursor = target ? "pointer" : "grab";
      invalidate();
    });

  function updateScene(s: State, reduced: boolean, dt: number): boolean {
    const { view } = s;
    const frame: Frame = { ...s, t: time };
    const metrics = compute(frame);
    const close = view === 2 || view === 3;
    if (view !== previous?.view) {
      // 初次进入才生成电路板与硅片贴图，往返时保留模型。
      if (view === 2) server ??= chassis(ctx);
      if (view === 3) die ??= chip(ctx);
      room.root.visible = !close;
      if (server) server.root.visible = view === 2;
      if (die) die.root.visible = view === 3;
      lighting(view);
      optics.tune(view === 4 ? .69 : view === 1 ? 1.09 : .916, view === 4 ? .31 : view === 1 ? .135 : .22, 1.18);
      opening = 0;
    }
    const goal = close ? (view === 2 ? s.pull : s.peel) / 100 : 0;
    // 等上一机位淡出再抬盖，让首次下钻也能看清托盘和芯片分离的过程。
    if (reduced) opening = goal;
    else if (fade < .35) opening = T.MathUtils.damp(opening, goal, 4.4, dt);
    if (Math.abs(goal - opening) < .002) opening = goal;
    if (view === 2) server?.frame(frame, metrics, opening);
    else if (view === 3) die?.frame(frame, metrics, opening);
    else room.frame(frame, metrics);
    const covered = (view === 2 && opening < .3 && goal >= .3) || (view === 3 && opening < .5 && goal >= .5);
    targets.update(s, opening, hover);
    overlay(s, metrics, lastW, lastH, fade > .32 || covered);
    return opening !== goal;
  }

  function draw(s: State, reduced: boolean, w: number, h: number, delta: number): void {
    if (!w || !h) return;
    const dt = T.MathUtils.clamp(delta, 0, .12);
    const resize = w !== lastW || h !== lastH || ctx.pixels.value !== canvas.height;
    const refocus = previous?.focus !== s.focus;
    if (resize) {
      lastW = w;
      lastH = h;
      ctx.pixels.value = canvas.height;
      optics.resize();
    }
    const cut = previous && (previous.aisle !== s.aisle ||
      (previous.view !== s.view && !([0, 4].includes(previous.view) && [0, 4].includes(s.view))) ||
      (s.view === 1 && previous.rack !== s.rack));
    if (reduced || resize) fade = 0;
    else if (refocus) fade = cut && optics.hold() ? 1 : 0;
    if (refocus) {
      tour = 0;
      hover = null;
      canvas.style.cursor = "grab";
    }
    if (s.revision !== previous?.revision) time = 0;
    else if (s.running) {
      time += dt;
      if (s.tour && (tour += dt) >= 6.5) {
        tour = 0;
        dispatch({ type: "next" });
      }
    }
    const moving = rig.update(s, w, h, dt, resize || !!cut, reduced);
    const openingChanged = updateScene(s, reduced, dt);
    fade = Math.max(0, fade - dt / .62);
    optics.render(scene, eye, T.MathUtils.smoothstep(fade, 0, 1));
    previous = s;
    if (s.running || moving || openingChanged || fade > 0) invalidate();
  }

  function dispose(): void {
    unbind();
    rig.dispose();
    targets.dispose();
    optics.dispose();
    disposeScene(scene);
  }
  return { draw, dispose };
}
