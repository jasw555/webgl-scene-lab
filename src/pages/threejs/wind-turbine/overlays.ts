import type { Camera } from "three";
import { positionLeader } from "@/shared/utils/leader";
import { createAnchorProjector } from "@/shared/threejs/effects/projectAnchor";
import { markers, type PartId } from "./parts";
import type { Turbine } from "./createTurbine";

export interface Overlays {
  slider: HTMLInputElement;
  labels: HTMLElement;
  popup: HTMLElement;
  leader: SVGLineElement;
}

export function trackOverlays(model: Turbine, camera: Camera, ui: Overlays): (selection: PartId | null, width: number, height: number) => void {
  const project = createAnchorProjector();
  const labels = markers.map((id: PartId): [PartId, HTMLElement | null] => [id, ui.labels.querySelector(`[data-part="${id}"]`)]);
  const { popup, leader } = ui;

  return (selection: PartId | null, width: number, height: number): void => {
    if (!selection) {
      leader.style.visibility = "hidden";
      if (ui.labels.hidden) return;
      for (const [id, label] of labels) {
        const anchor = model.anchors.get(id);
        if (!label || !anchor) continue;
        const { x, y, visible } = project(anchor, camera, width, height);
        label.style.visibility = visible && y > 90 && y < height - 55 ? "visible" : "hidden";
        label.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
      return;
    }
    const anchor = model.anchors.get(selection);
    if (!anchor) return;
    const point = project(anchor, camera, width, height);
    const w = popup.offsetWidth;
    const h = popup.offsetHeight;
    const mobile = width < 660;
    const x = mobile ? (width - w) / 2 : Math.min(width - w - 22, Math.max(16, point.x + width * 0.265));
    const y = Math.max(54, Math.min(height - h - 90, mobile ? point.y + height * 0.215 : point.y - h * 0.65));
    popup.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    positionLeader(leader, point.visible && !mobile, point.x, point.y, x, y + h * 0.48);
  };
}
