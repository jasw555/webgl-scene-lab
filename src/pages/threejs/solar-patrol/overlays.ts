import { MathUtils, type Camera, type Object3D } from "three";
import { createAnchorProjector } from "@/shared/threejs/effects/projectAnchor";
import { positionLeader } from "@/shared/utils/leader";
import { anomalies, duration, panels, timestamp, type Flight, type Panel } from "./mission";
import { createThermogram } from "./thermal";
import type { PatrolState, Subject } from "./state";

export interface Elements {
  popup: HTMLDivElement;
  leader: SVGLineElement;
  image: HTMLCanvasElement;
  reading: HTMLSpanElement;
  progress: HTMLInputElement;
  clock: HTMLElement;
  markers: HTMLDivElement;
}

type Update = (s: PatrolState, pose: Flight, time: number, width: number, height: number) => void;

export function connectOverlays(camera: Camera, anchors: Map<Subject, Object3D>, ui: Elements): Update {
  const project = createAnchorProjector();
  const thermogram = createThermogram(ui.image);
  const { popup, progress, leader } = ui;
  const pins = anomalies.map((p: Panel): [Panel, HTMLElement | null] =>
    [p, ui.markers.querySelector(`[data-pin="${p.index}"]`)]);
  let right = true;
  function place(anchor: Object3D, width: number, height: number): void {
    const { x, y, visible } = project(anchor, camera, width, height);
    popup.style.visibility = visible ? "visible" : "hidden";
    if (!visible) { leader.style.visibility = "hidden"; return; }
    const w = popup.offsetWidth, h = popup.offsetHeight;
    const compact = width < 640;
    const gap = Math.min(width * .28, height * .34);
    if (x > width - w - gap - 12) right = false;
    else if (x < w + gap + 12) right = true;
    const top = compact ? 56 : 80;
    const bottom = Math.max(top, height - (compact ? 104 : 100) - h);
    const left = MathUtils.clamp(compact ? x - w / 2 : right ? x + gap : x - w - gap, 10, width - w - 10);
    const above = compact && y > bottom + h * .5;
    const py = MathUtils.clamp(compact ? (above ? y - h - 58 : bottom) : y - h * .52, top, bottom);
    popup.style.transform = `translate3d(${left}px,${py}px,0)`;
    positionLeader(leader, true, x, y, compact ? left + w / 2 : right ? left : left + w,
      compact ? (above ? py + h : py) : py + h / 2);
  }

  return (s: PatrolState, pose: Flight, time: number, width: number, height: number): void => {
    const now = timestamp(time);
    if (ui.clock.textContent !== now) ui.clock.textContent = now;
    progress.value = String(time);
    progress.setAttribute("aria-valuetext", now);
    progress.style.setProperty("--done", `${100 * time / duration}%`);
    if (s.view === "overview") {
      for (const [p, button] of pins) {
        const anchor = anchors.get(p.index);
        if (!button || !anchor) continue;
        const point = project(anchor, camera, width, height);
        button.style.visibility = point.visible && time >= p.peakContact ? "visible" : "hidden";
        button.style.transform = `translate3d(${point.x}px,${point.y}px,0)`;
      }
    }
    if (s.selected === null) { leader.style.visibility = "hidden"; return; }
    const anchor = anchors.get(s.selected);
    if (!anchor) return;
    let label: string;
    if (s.selected === "aircraft") {
      label = `${String.fromCharCode(65 + pose.row)} 排 · ${time >= duration ? "巡检结束" : s.running ? "巡检中" : "已暂停"}`;
    } else {
      const panel = panels[s.selected];
      label = time < panel.contact ? "未扫描" : time < panel.peakContact ? "扫描中" :
        `${panel.hot ? "局部热斑" : "温度正常"} · ${panel.peak} °C`;
      thermogram(panel, time);
    }
    if (ui.reading.textContent !== label) ui.reading.textContent = label;
    place(anchor, width, height);
  };
}
