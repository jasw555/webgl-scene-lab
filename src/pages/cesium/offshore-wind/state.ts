import type { Viewer } from "cesium";
import { advanceFlylineTime } from "@/shared/cesium/flylineMath";
import { decodeOffshore, encodeOffshore, type FarmView } from "@/shared/utils/offshoreLink";
import { createFarm } from "./farm";
import { bindControls } from "./controls";
import { createFarmCamera } from "./camera";

export interface FarmState {
  unit: number;
  selected: number | null;
  view: FarmView;
  flow: boolean;
  labels: boolean;
  night: boolean;
  running: boolean;
}

export interface FarmSession {
  read(): FarmState;
  subscribe(listener: () => void): () => void;
  select(id: number | null): void;
  focus(view: FarmView): void;
  toggle(key: "night" | "flow" | "labels" | "running"): void;
  reset(): void;
  search(): string;
  dispose(): void;
}

function initial(reduced: boolean): FarmState {
  return { unit: 3, selected: null, view: "near", flow: false, labels: false, night: false, running: !reduced };
}

export function startFarm(viewer: Viewer, search: string): FarmSession {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const saved = decodeOffshore(search);
  const camera = createFarmCamera(viewer, saved);
  const farm = createFarm(viewer);
  const { scene } = viewer;
  let state: FarmState = saved ? {
    unit: saved.unit, selected: saved.unit, view: saved.view, flow: saved.flow, labels: saved.labels,
    night: saved.night, running: saved.running && !motion.matches,
  } : initial(motion.matches);
  const listeners = new Set<() => void>();
  let elapsed = saved?.elapsed ?? 0;
  let last = performance.now();
  let disposed = false;

  function update(patch: Partial<FarmState>, focus = false): void {
    if (disposed) return;
    state = { ...state, ...patch };
    if (focus) camera.focus(state.view, state.unit, !motion.matches);
    farm.update(state);
    farm.tick(elapsed);
    scene.requestRender();
    for (const listener of listeners) listener();
  }

  function select(id: number | null): void {
    if (id === null) update({ selected: null });
    else if (id === 0) update({ selected: 0, view: "station" }, true);
    else {
      const grid = state.view === "grid";
      update({ unit: id, selected: id, view: grid ? "grid" : "near" }, !grid);
    }
  }

  function focus(view: FarmView): void {
    const detail = view === "orbit" || (view === "near" && state.view === "grid" && state.selected !== null);
    const exportLine = view === "grid" && state.selected === 0;
    update({ view, selected: exportLine ? 0 : detail ? state.unit : null }, true);
  }

  function snapshot(): string {
    const { unit, view, flow, labels, night, running } = state;
    const { positionWC: p, heading, pitch, roll } = viewer.camera;
    return encodeOffshore({ unit, position: [p.x, p.y, p.z], heading, pitch, roll,
      view, range: camera.range(), manual: camera.manual(), elapsed, flow, labels, night, running });
  }

  function reduce(): void {
    if (motion.matches) update({ running: false }, true);
  }

  update({});
  const unbind = bindControls(viewer, camera, select);
  motion.addEventListener("change", reduce);
  const removeFrame = scene.preUpdate.addEventListener((): void => {
    const now = performance.now();
    const delta = Math.max(0, Math.min(.1, (now - last) / 1000));
    last = now;
    camera.frame(delta, state.running);
    if (!state.running || document.hidden) return;
    elapsed = advanceFlylineTime(elapsed, delta, 1, false);
    farm.tick(elapsed);
    scene.requestRender();
  });

  return {
    read: (): FarmState => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return (): void => { listeners.delete(listener); };
    },
    focus, select, search: snapshot,
    toggle: (key): void => update({ [key]: !state[key] }),
    reset(): void { elapsed = 0; update(initial(motion.matches), true); },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      removeFrame();
      unbind();
      motion.removeEventListener("change", reduce);
      listeners.clear();
      farm.dispose();
    },
  };
}
