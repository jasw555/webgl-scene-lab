import { MathUtils, type Camera } from "three";
import { createAnchorProjector, type ScreenPoint } from "@/shared/threejs/effects/projectAnchor";
import type { Warehouse } from "./warehouse";
import { markers, type SiteId } from "./sites";

export interface OverlayRefs {
  labels: HTMLDivElement;
  card: HTMLDivElement;
  line: SVGLineElement;
}

export function connectOverlays(
  model: Warehouse, camera: Camera, { labels, card, line }: OverlayRefs,
): (id: SiteId | null, width: number, height: number) => void {
  const project = createAnchorProjector();
  const pins = markers.map((id: SiteId): [SiteId, HTMLElement | null] => [id, labels.querySelector(`[data-site="${id}"]`)]);
  let right = true;
  function leader(point: ScreenPoint, x: number, y: number): void {
    line.x1.baseVal.value = point.x;
    line.y1.baseVal.value = point.y;
    line.x2.baseVal.value = x;
    line.y2.baseVal.value = y;
  }

  return (id: SiteId | null, width: number, height: number): void => {
    const narrow = width < 640;
    const top = narrow ? 64 : 93;
    const bottom = height - (narrow ? 85 : 103);
    const anchor = id && model.anchors.get(id);
    if (anchor) {
      const point = project(anchor, camera, width, height);
      card.style.visibility = line.style.visibility = point.visible ? "visible" : "hidden";
      if (!point.visible) return;
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      const gap = Math.min(125, width * 0.16);
      // 两侧切换留出滞回区，移动目标在中心附近不会引发弹窗抖动。
      if (point.x > width - w - gap - 14) right = false;
      else if (point.x < w + gap + 14) right = true;
      const x = MathUtils.clamp(narrow ? point.x - w / 2 : right ? point.x + gap : point.x - gap - w, 12, width - w - 12);
      const y = MathUtils.clamp(narrow ? point.y + 58 : point.y - h * 0.8, top, Math.max(top, bottom - h));
      card.style.transform = `translate3d(${x}px,${y}px,0)`;
      leader(point, narrow ? x + w / 2 : right ? x : x + w, narrow ? y : y + h * 0.65);
      return;
    }
    line.style.visibility = "hidden";
    if (labels.hidden) return;
    const agv = model.anchors.get("agv");
    const vehicle = agv && project(agv, camera, width, height);
    for (const [key, element] of pins) {
      const node = model.anchors.get(key);
      if (!node || !element) continue;
      const p = project(node, camera, width, height);
      const overlaps = key !== "agv" && vehicle?.visible && Math.abs(p.x - vehicle.x) < 95 && Math.abs(p.y - vehicle.y) < 34;
      element.style.visibility = p.visible && !overlaps && p.x > 46 && p.x < width - 46 && p.y > top + 50 && p.y < bottom + 40 ? "visible" : "hidden";
      element.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
    }
  };
}
