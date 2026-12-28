import { Cartesian2, Cartesian3, SceneTransforms, type Viewer } from "cesium";
import type { FarmCamera } from "./camera";
import { world } from "./frame";
import { station, units } from "./layout";

const anchors = [station, ...units].map(({ id, x, y }): Cartesian3 => world(x, y, id === 0 ? 24 : 56));

export function project(viewer: Viewer, id: number): Cartesian2 | undefined {
  const { scene, camera } = viewer;
  const point = anchors[id];
  const to = Cartesian3.subtract(point, camera.positionWC, new Cartesian3());
  if (Cartesian3.dot(to, camera.directionWC) <= 0) return undefined;
  return SceneTransforms.worldToWindowCoordinates(scene, point);
}

/** 近处用真实网格拾取。远景塔筒只有数个像素，给轮毂保留最小触控半径。 */
function pick(viewer: Viewer, event: PointerEvent): number | null {
  const rect = viewer.canvas.getBoundingClientRect();
  const p = new Cartesian2(event.clientX - rect.left, event.clientY - rect.top);
  let nearest: number | null = null;
  let radius = event.pointerType === "touch" ? 20 : 12;
  for (let id = 0; id < anchors.length; id++) {
    const location = project(viewer, id);
    if (!location) continue;
    const distance = Cartesian2.distance(location, p);
    if (distance < radius) { nearest = id; radius = distance; }
  }
  if (nearest !== null) return nearest;
  const hit: unknown = viewer.scene.pick(p, 5, 5);
  if (hit && typeof hit === "object" && "id" in hit && typeof hit.id === "number" && anchors[hit.id]) return hit.id;
  return null;
}

export function bindControls(viewer: Viewer, camera: FarmCamera, select: (id: number | null) => void): () => void {
  const canvas = viewer.canvas;
  const controller = new AbortController();
  const { signal } = controller;
  const pointers = new Map<number, PointerEvent>();
  let dragging = false;
  let start: PointerEvent | null = null;

  canvas.addEventListener("pointerdown", (event: PointerEvent): void => {
    if (event.button !== 0) return;
    pointers.set(event.pointerId, event);
    canvas.setPointerCapture(event.pointerId);
    start = event;
    dragging = pointers.size > 1;
  }, { signal });
  canvas.addEventListener("pointermove", (event: PointerEvent): void => {
    const prev = pointers.get(event.pointerId);
    if (!prev || !start) return;
    if (!dragging && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 5) return;
    dragging = true;
    pointers.set(event.pointerId, event);
    const other = Array.from(pointers.values()).find((p: PointerEvent): boolean => p.pointerId !== event.pointerId);
    if (other) {
      const separation = (p: PointerEvent): number => Math.max(1, Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY));
      camera.zoom(separation(prev) / separation(event));
    } else {
      camera.drag(event.clientX - prev.clientX, event.clientY - prev.clientY);
    }
  }, { signal });
  canvas.addEventListener("pointerup", (event: PointerEvent): void => {
    if (pointers.delete(event.pointerId) && !dragging) select(pick(viewer, event));
  }, { signal });
  canvas.addEventListener("lostpointercapture", (event: PointerEvent): void => {
    pointers.delete(event.pointerId);
  }, { signal });
  canvas.addEventListener("wheel", (event: WheelEvent): void => {
    event.preventDefault();
    camera.zoom(Math.exp(Math.max(-.35, Math.min(.35, event.deltaY * .0015))));
  }, { signal, passive: false });
  return (): void => controller.abort();
}
