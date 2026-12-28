import * as T from "three";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { createPartHighlight } from "@/shared/threejs/effects/partHighlight";
import { disposeScene } from "@/shared/threejs/effects/disposeScene";
import { buildProduction, type Device } from "./production";
import { cycle, period } from "./cycle";
import { createRig } from "./camera";
import { lightWorkshop } from "./lighting";
import { connectOverlays, type Elements } from "./overlays";
import type { State, Action } from "./state";

export interface WorkshopViewer {
  draw(s: State, reduced: boolean, width: number, height: number, dt: number): void;
  dispose(): void;
}

export function createViewer(renderer: T.WebGLRenderer, eye: T.PerspectiveCamera,
  ui: Elements, dispatch: (action: Action) => void, invalidate: () => void): WorkshopViewer {
  const scene = new T.Scene();
  const canvas = renderer.domElement;
  const lighting = lightWorkshop(scene, renderer, canvas.clientWidth < 700);
  const { devices, update } = buildProduction(scene);
  const lookup = new Map(devices.map((d: Device): [string, Device] => [d.id, d]));
  const owner = new Map<T.Mesh, string>();
  const pickable: T.Mesh[] = [];
  const overlay = connectOverlays(eye, ui, devices);
  const highlight = createPartHighlight();
  let previous: State | undefined;
  let hover: string | null = null;
  let time = 0, tour = 0, lastW = 0, lastH = 0, round = -1;
  const rig = createRig(eye, canvas, (): void => dispatch({ type: "manual" }), invalidate);

  function refresh(): void {
    owner.clear();
    pickable.length = 0;
    for (const d of devices) for (const mesh of d.meshes) {
      let node: T.Object3D | null = mesh;
      while (node && node.visible) node = node.parent;
      if (node) continue;
      owner.set(mesh, d.id);
      pickable.push(mesh);
    }
  }

  function mark(id: string | null): void {
    const selected = id && lookup.get(id);
    const target = selected || (hover && lookup.get(hover));
    if (!target) return highlight.clear();
    highlight.set(target.meshes, selected ? "selected" : "hover");
  }
  const unbind = bindPicking<string>(canvas, eye, { owner, pickable },
    (id: string | null): void => dispatch({ type: "pick", id }),
    (id: string | null): void => {
      if (id === hover) return;
      hover = id;
      canvas.style.cursor = id ? "pointer" : "grab";
      mark(previous?.selected ?? null);
      invalidate();
    });

  function draw(s: State, reduced: boolean, w: number, h: number, delta: number): void {
    if (!w || !h) return;
    const resized = w !== lastW || h !== lastH;
    const dt = T.MathUtils.clamp(delta, 0, .13);
    const refocus = previous?.focus !== s.focus;
    if (refocus) {
      tour = 0;
      hover = null;
      canvas.style.cursor = "grab";
      mark(s.selected);
    }
    const seek = previous?.seek !== s.seek;
    if (seek) time = Math.max(0, round) * period + s.time;
    else if (s.running) {
      time += dt * s.speed;
      if (s.tour && (tour += dt * s.speed) >= period) {
        tour = 0;
        dispatch({ type: "next" });
      }
    }
    // 拖到 24 秒时保留本轮末帧，恢复播放后再切到下一轮。
    const c = cycle(time, !s.running && round >= 0 ? round : undefined);
    let device = s.selected ? lookup.get(s.selected) : undefined;
    const crossing = round !== c.round;
    const from = crossing && device?.point.getWorldPosition(new T.Vector3());
    if (seek || s.running) update(c);
    if (crossing) {
      round = c.round;
      refresh();
      // 出站车辆回收到线首时结束跟随，避免镜头横穿整个厂房。
      if (device && from && (device.point.getWorldPosition(new T.Vector3()).distanceTo(from) > 12 ||
        !device.meshes.some((m: T.Mesh): boolean => owner.has(m)))) {
        device = undefined;
        dispatch({ type: "escape" });
      }
    }
    const moving = rig.update(s, device, c, dt, reduced, resized);
    overlay(s, c, w, h, moving);
    renderer.toneMappingExposure = s.view === 4 && !device ? 1.21 : .845;
    lighting.follow(rig.target, seek || s.running);
    renderer.render(scene, eye);
    previous = s;
    lastW = w;
    lastH = h;
    if (s.running || moving) invalidate();
  }

  function dispose(): void {
    unbind();
    rig.dispose();
    highlight.dispose();
    lighting.dispose();
    disposeScene(scene);
  }
  return { draw, dispose };
}
