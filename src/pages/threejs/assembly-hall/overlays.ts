import { MathUtils, type Camera } from "three";
import { createAnchorProjector } from "@/shared/threejs/effects/projectAnchor";
import { positionLeader } from "@/shared/utils/leader";
import type { Device } from "./production";
import type { Cycle } from "./cycle";
import { primary, showSteps, stationView, type State } from "./state";

export interface Elements {
  pin: HTMLButtonElement;
  popup: HTMLDivElement;
  leader: SVGLineElement;
  reading: HTMLSpanElement;
  phase: HTMLSpanElement;
  slider: HTMLInputElement;
  clock: HTMLOutputElement;
  station: { index: number };
}

export function connectOverlays(eye: Camera, ui: Elements, devices: Device[]):
  (s: State, c: Cycle, w: number, h: number, moving: boolean) => void {
  const project = createAnchorProjector();
  const { pin, popup, leader, reading, phase, slider, clock } = ui;
  const byId = new Map(devices.map((d: Device): [string, Device] => [d.id, d]));
  let right = true;
  return (s: State, c: Cycle, w: number, h: number, moving: boolean): void => {
    const time = c.second.toFixed(1);
    if (slider.valueAsNumber !== Number(time)) slider.value = time;
    if (clock.value !== time + " s") clock.value = time + " s";
    const main = byId.get(primary[s.view]);
    const target = s.selected ? byId.get(s.selected) : main;
    const status = c.travel > 0 ? "滑橇移送" : target?.status ?? "座舱随车";
    if (phase.textContent !== status) phase.textContent = status;
    const pos = target && project(target.anchor, eye, w, h);
    const compact = w < 680;
    const top = compact ? 88 : 73;
    const bottom = h - (compact ? 113 : 125) - (showSteps(s) ? 39 : 0);
    const show = !!pos?.visible && !moving;
    const showPin = show && !s.selected && s.labels && pos.y > top + 59 && pos.y < bottom + 17;
    const card = show && !!s.selected;
    pin.style.visibility = showPin ? "visible" : "hidden";
    popup.style.visibility = card ? "visible" : "hidden";
    if (!card) leader.style.visibility = "hidden";
    if (!pos || !target) return;
    const { x, y } = pos;
    if (showPin) {
      const margin = pin.offsetWidth / 2 + 6;
      const left = MathUtils.clamp(x, margin, w - margin);
      pin.style.transform = `translate3d(${left}px,${y - 34}px,0)`;
    }
    if (!card) return;
    ui.station.index = stationView(target.id, target.slot);
    if (reading.textContent !== target.status) reading.textContent = target.status;
    const width = popup.offsetWidth, height = popup.offsetHeight;
    const gap = Math.min(.23 * w, .31 * h);
    if (x + width + 90 > w) right = false;
    else if (x < width + 90) right = true;
    const left = MathUtils.clamp(compact ? x - width / 2 : right ? x + gap : x - gap - width, 8, w - width - 8);
    const above = compact && y > bottom - height * .69;
    const py = MathUtils.clamp(compact ? (above ? y - height - 20 : bottom - height) : y - height * .72, top, Math.max(top, bottom - height));
    popup.style.transform = `translate3d(${left}px,${py}px,0)`;
    positionLeader(leader, true, x, y, compact ? left + width / 2 : right ? left : left + width,
      compact ? above ? py + height : py : py + height / 2);
  };
}
