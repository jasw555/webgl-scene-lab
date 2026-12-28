import { type WebGLRenderer, type PerspectiveCamera } from "three";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { duration, flightAt } from "./mission";
import { advance, type PatrolState, type Action, type Subject } from "./state";
import { createPlant } from "./plant";
import { createTargets } from "./targets";
import { createRig } from "./camera";
import { connectOverlays, type Elements } from "./overlays";

export interface PatrolViewer {
  draw(state: PatrolState, reduced: boolean, width: number, height: number, dt: number): void;
  dispose(): void;
}

export function createViewer(renderer: WebGLRenderer, camera: PerspectiveCamera, ui: Elements,
  dispatch: (action: Action) => void, invalidate: () => void): PatrolViewer {
  const canvas = renderer.domElement;
  const plant = createPlant(renderer, invalidate);
  const targets = createTargets(plant.scene, plant.drone);
  const overlays = connectOverlays(camera, targets.anchors, ui);
  const rig = createRig(camera, canvas, plant.drone.position, (): void => dispatch({ type: "manual" }), invalidate);
  const clock = { time: 0, until: duration };
  let previous: PatrolState | undefined;
  let hovered: Subject | null = null;
  const unbind = bindPicking(canvas, camera, targets,
    (id: Subject | null): void => dispatch({ type: "select", id }),
    (id: Subject | null): void => {
      if (hovered === id) return;
      hovered = id;
      canvas.style.cursor = id === null ? "grab" : "pointer";
      targets.mark(previous?.selected ?? null, id);
      invalidate();
    });

  function draw(state: PatrolState, reduced: boolean, width: number, height: number, dt: number): void {
    if (!width || !height) return;
    const end = advance(clock, state, previous, dt);
    const pose = flightAt(clock.time);
    if (previous?.selected !== state.selected || previous?.view !== state.view) {
      hovered = null;
      canvas.style.cursor = "grab";
      targets.mark(state.selected, null);
    }
    plant.update(clock.time, pose, state.beam && clock.time < duration, state.thermal, state.view === "overview");
    const moving = rig.update(state, previous, reduced, width, height, Math.min(dt, .12));
    overlays(state, pose, clock.time, width, height);
    plant.render(camera, width, height, state.view === "follow");
    previous = state;
    if (end) dispatch({ type: "pause" });
    if (moving || (state.running && !end)) invalidate();
  }
  function dispose(): void {
    unbind();
    rig.dispose();
    targets.dispose();
    plant.dispose();
  }
  return { draw, dispose };
}
