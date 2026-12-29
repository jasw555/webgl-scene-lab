import * as T from "three";
import { createPartHighlight } from "../effects/partHighlight";
import { bindPicking } from "../effects/meshPicking";
import { createAnchorProjector } from "../effects/projectAnchor";
import { positionLeader } from "../../utils/leader";
import type { Model, Target, Point } from "./types";

export interface Overlay {
  card: HTMLElement;
  marker: HTMLElement;
  line: SVGLineElement;
  top: HTMLElement | null;
  bottom: HTMLElement | null;
}
interface Selection {
  update(id: number | null): void;
  highlight(id: number | null): void;
  dispose(): void;
}

export function locationOf(target: Target): Point {
  return typeof target.at === "function" ? target.at() : target.at;
}

function place({ card, marker, line, top, bottom }: Overlay, x: number, y: number, width: number): void {
  const left = x > width * .55 ? x - card.offsetWidth - 74 : x + 74;
  const px = T.MathUtils.clamp(left, 10, width - card.offsetWidth - 10);
  const high = top ? top.offsetTop + top.offsetHeight + 8 : 8;
  const low = (bottom?.offsetTop ?? card.parentElement!.clientHeight) - card.offsetHeight - 8;
  const py = T.MathUtils.clamp(y - (width < 600 ? card.offsetHeight + 28 : card.offsetHeight * .8), high, low);
  card.style.transform = "translate(" + px + "px," + py + "px)";
  marker.style.transform = "translate(" + x + "px," + y + "px)";
  positionLeader(line, true, x, y, px + card.offsetWidth / 2, py + card.offsetHeight / 2);
}

export function bindSelection(
  model: Model, canvas: HTMLCanvasElement, cam: T.Camera, overlay: Overlay | null,
  choose: (id: number | null) => void, invalidate: () => void,
): Selection {
  const highlighter = createPartHighlight(), project = createAnchorProjector();
  const anchor = new T.Object3D();
  const owner = new Map<T.Object3D, number>(), pickable: T.Mesh[] = [];
  const boxes = new Map<number, T.Mesh>();
  const material = new T.MeshBasicMaterial({ visible: false });
  const groups = model.targets.map((target: Target, id: number): T.Mesh[] => {
    const meshes = new Set<T.Mesh>();
    for (const object of target.objects ?? []) object.traverse((child: T.Object3D): void => {
      if (child instanceof T.Mesh) meshes.add(child);
    });
    if (target.box) {
      const box = new T.Mesh(new T.BoxGeometry(...target.box), material);
      boxes.set(id, box);
      owner.set(box, id);
    }
    for (const mesh of meshes) if (!owner.has(mesh)) owner.set(mesh, id);
    return [...meshes];
  });

  let selected: number | null = null, hover: number | null = null;
  function tint(): void {
    const id = selected ?? hover;
    if (id === null) highlighter.clear();
    else highlighter.set(groups[id], selected === null ? "hover" : "selected");
    invalidate();
  }
  const release = bindPicking(canvas, cam, { owner, pickable, hitTest(ray: T.Raycaster, click: boolean): number | null {
    const custom = model.pick?.(ray, click);
    if (custom != null) return custom;
    pickable.length = 0;
    for (const [id, target] of model.targets.entries()) {
      if (target.visible && !target.visible()) continue;
      for (const object of target.objects ?? []) object.traverseVisible((child: T.Object3D): void => {
        if (child instanceof T.Mesh && owner.get(child) === id) pickable.push(child);
      });
      const box = boxes.get(id);
      if (box) {
        box.position.fromArray(locationOf(target));
        box.updateMatrixWorld();
        pickable.push(box);
      }
    }
    return null;
  } }, choose, (id: number | null): void => {
    if (hover === id) return;
    hover = id;
    canvas.style.cursor = hover === null ? "" : "pointer";
    if (selected === null) tint();
  });
  return {
    highlight(id: number | null): void {
      selected = id;
      hover = null;
      tint();
    },
    update(id: number | null): void {
      if (!overlay) return;
      const target = id === null ? undefined : model.targets[id];
      if (target) anchor.position.fromArray(locationOf(target));
      const point = project(anchor, cam, canvas.clientWidth, canvas.clientHeight);
      const show = target && point.visible && (target.visible?.() ?? true);
      overlay.card.style.visibility = overlay.marker.style.visibility = show ? "visible" : "hidden";
      if (show) place(overlay, point.x, point.y, canvas.clientWidth);
      else overlay.line.style.visibility = "hidden";
    },
    dispose(): void {
      release();
      highlighter.dispose();
      material.dispose();
      for (const box of boxes.values()) box.geometry.dispose();
    },
  };
}
