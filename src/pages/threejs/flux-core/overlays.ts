import { MathUtils, type Object3D, type Camera } from "three";
import { createAnchorProjector } from "@/shared/threejs/effects/projectAnchor";
import { positionLeader } from "@/shared/utils/leader";
import type { Metrics } from "./model";
import type { State } from "./state";

export interface Elements {
  pin: HTMLButtonElement;
  popup: HTMLDivElement;
  leader: SVGLineElement;
  reading: HTMLSpanElement;
  thermal: HTMLSpanElement;
}
type Update = (s: State, metrics: Metrics, width: number, height: number, hiding: boolean) => void;

export function connectOverlays(camera: Camera, ui: Elements, anchor: Object3D): Update {
  const project = createAnchorProjector();
  const { popup, pin, leader, reading, thermal } = ui;
  const format = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
  let right = true;
  return (s: State, m: Metrics, width: number, height: number, hiding: boolean): void => {
    const { x, y, visible } = project(anchor, camera, width, height);
    const slim = width < 660;
    const top = slim ? 91 : 78, bottom = height - (slim ? 113 : 135);
    const show = visible && !hiding;
    const card = s.popup && show;
    const marker = !s.popup && s.labels && show && y > top + 40 && y < bottom + 20;
    pin.style.visibility = marker ? "visible" : "hidden";
    popup.style.visibility = card ? "visible" : "hidden";
    if (!card) leader.style.visibility = "hidden";
    if (!card && !marker) return;
    const temp = format.format(m.active.junction) + " °C";
    if (marker) {
      const offset = s.view === 1 && !s.aisle ? Math.min(190, width * .36) : 0;
      const left = MathUtils.clamp(x + offset, pin.offsetWidth / 2 + 5, width - pin.offsetWidth / 2 - 5);
      const stem = offset ? 0 : Math.min(slim ? 28 : 43, y - top - 32);
      pin.style.transform = `translate3d(${left}px,${y - stem + (offset ? 15 : 0)}px,0)`;
      pin.style.setProperty("--stem", stem + "px");
      pin.style.setProperty("--dx", x - left + "px");
      if (offset) positionLeader(leader, true, x, y, left - pin.offsetWidth / 2, y);
      const value = s.view === 0 || s.view === 4 ? temp : "";
      if (thermal.textContent !== value) thermal.textContent = value;
      return;
    }
    const text = "机柜结温 " + temp + " · 负载 " + format.format(m.active.utilization) + "%";
    if (reading.textContent !== text) reading.textContent = text;
    const w = popup.offsetWidth, h = popup.offsetHeight;
    if (x > width - w - 70) right = false;
    else if (x < w + 70) right = true;
    const gap = Math.min(.3 * width, (s.view === 3 ? .355 : .27) * height);
    const left = MathUtils.clamp(slim ? x - w / 2 : right ? x + gap : x - gap - w, 8, width - w - 8);
    const above = slim && y > bottom - h * .63;
    const py = MathUtils.clamp(slim ? above ? y - h - 25 : bottom - h : y - h * .75, top, Math.max(top, bottom - h));
    popup.style.transform = `translate3d(${left}px,${py}px,0)`;
    positionLeader(leader, true, x, y, slim ? left + w / 2 : right ? left : left + w,
      slim ? above ? py + h : py : py + h * .58);
  };
}
