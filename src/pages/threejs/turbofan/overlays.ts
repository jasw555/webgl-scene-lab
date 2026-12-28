import * as T from "three";
import { createAnchorProjector } from "@/shared/threejs/effects/projectAnchor";
import { positionLeader } from "@/shared/utils/leader";
import type { Model } from "./model";
import type { State } from "./state";

export interface Elements {
  popup: HTMLDivElement;
  leader: SVGLineElement;
  labels: HTMLDivElement;
  probe: HTMLOutputElement;
  dock: HTMLDivElement;
  header: HTMLElement;
}

export function connectOverlays(eye: T.Camera, ui: Elements, model: Model):
  (s: State, w: number, h: number, moving: boolean) => void {
  const project = createAnchorProjector();
  const { labels, probe, popup, leader, dock, header } = ui;
  const pins = [...labels.querySelectorAll("button")];
  const clamp = T.MathUtils.clamp;

  function place(el: HTMLElement, x: number, y: number): void {
    el.style.transform = `translate3d(${x}px,${y}px,0)`;
  }
  return (s: State, w: number, h: number, moving: boolean): void => {
    const top = header.offsetHeight + 8, bottom = h - dock.offsetHeight - 24;
    const compact = w < 710;
    const showLabels = s.labels && s.view === -1 && s.probe === null && !moving;
    labels.hidden = !showLabels;
    if (showLabels) {
      const used: [number, number, number][] = [];
      pins.forEach((pin: HTMLButtonElement): void => {
        const id = Number(pin.value);
        const pos = project(model.anchors[id], eye, w, h);
        const margin = pin.offsetWidth / 2 + 6;
        const x = clamp(pos.x, margin, w - margin);
        const direction = id === 3 ? 1 : -1;
        const y = [48, 84, 120, -48].map((length: number): number =>
          clamp(pos.y + direction * length, top + 16, bottom - 17)
        ).find((py: number): boolean => !used.some(([a, b, r]): boolean =>
          Math.abs(py - b) < 35 && Math.abs(x - a) < margin + r));
        if (!pos.visible || y === undefined) {
          pin.style.visibility = "hidden";
          return;
        }
        pin.style.visibility = "visible";
        used.push([x, y, margin]);
        place(pin, x, y);
        pin.style.setProperty("--stem", (pos.y - y) + "px");
      });
    }
    if (s.probe !== null) {
      const p = project(model.sensor, eye, w, h);
      const margin = probe.offsetWidth / 2 + 8;
      probe.style.visibility = p.visible && !moving ? "visible" : "hidden";
      place(probe, clamp(p.x, margin, w - margin), clamp(p.y - 52, top, bottom - 38));
    }
    const pos = s.selected !== null && project(model.anchors[s.selected], eye, w, h);
    if (!pos || !pos.visible || moving) {
      popup.style.visibility = leader.style.visibility = "hidden";
      return;
    }
    popup.style.visibility = "visible";
    const width = popup.offsetWidth, height = popup.offsetHeight;
    const { x, y } = pos;
    const right = x < w * .56;
    const left = compact ? (w - width) / 2 : right ? w - width - 18 : 18;
    const py = compact ? Math.max(top, bottom - height) : clamp(y - height * .67, top, Math.max(top, bottom - height));
    place(popup, left, py);
    positionLeader(leader, true, x, y, compact ? w / 2 : right ? left : left + width, compact ? py : py + height * .45);
  };
}
