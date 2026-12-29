import { MathUtils, Object3D, type Camera } from "three";
import { createAnchorProjector } from "@/shared/threejs/effects/projectAnchor";
import { positionLeader } from "@/shared/utils/leader";
import { branches, types, offsetOf, zOf, type Metrics } from "./network";
import type { State } from "./state";

export interface Elements {
  markers: HTMLDivElement;
  popup: HTMLDivElement;
  leader: SVGLineElement;
  reading: HTMLSpanElement;
}
type Update = (s: State, metrics: Metrics, width: number, height: number, fading: boolean) => void;

function anchor(x: number, y: number, z: number): Object3D {
  const node = new Object3D();
  node.position.set(x, y, z);
  return node;
}

export function connectOverlays(camera: Camera, ui: Elements): Update {
  const project = createAnchorProjector();
  const { popup, reading, leader } = ui;
  const pins = Array.from(ui.markers.querySelectorAll("button"));
  const equipment = [anchor(-24, -2.5, 14.6), anchor(18.5, -7.45, 7.13)];
  const districts = branches.map(([x]: [number, string, number]): Object3D => anchor(x, 9.3, -6.5));
  const valve = new Object3D();
  const format = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
  let right = true;
  function markers(s: State, width: number, height: number, fading: boolean): void {
    const narrow = width < 640;
    const used: [number, number][] = [];
    for (const [i, el] of pins.entries()) {
      const visible = !fading && s.labels && (i < 2 ? s.view === 0 : s.view === 1);
      el.style.visibility = "hidden";
      if (!visible) continue;
      const point = project(i < 2 ? equipment[i] : districts[i - 2], camera, width, height);
      if (!point.visible) continue;
      const x = MathUtils.clamp(point.x, 50, width - 50);
      let y = point.y - (narrow ? 36 : 50);
      for (const [px, py] of used) if (Math.abs(px - x) < 96 && Math.abs(py - y) < 34) y = py - 38;
      if (y < (narrow ? 84 : 68) || y > height - 118) continue;
      el.style.visibility = "visible";
      el.style.setProperty("--anchor-x", `${x}px`);
      el.style.transform = `translate3d(var(--anchor-x),${y}px,0)`;
      el.style.setProperty("--stem", `${point.y - y}px`);
      used.push([x, y]);
    }
  }

  return (s: State, m: Metrics, width: number, height: number, fading: boolean): void => {
    markers(s, width, height, fading);
    if (!s.popup || fading) {
      popup.style.visibility = leader.style.visibility = "hidden";
      return;
    }
    valve.position.set(branches[s.zone][0] + offsetOf(s.selected), types[s.selected][3] + .54, zOf(s.selected));
    const at = s.view === 2 ? valve : equipment[s.view - 3];
    const { x, y, visible } = project(at, camera, width, height);
    popup.style.visibility = visible ? "visible" : "hidden";
    if (!visible) { leader.style.visibility = "hidden"; return; }
    const label = s.view === 2 ? `支路流量  ${format.format(m.sector)} m³/h`
      : s.view === 3 ? `${m.pump} 台运行 · ${format.format(m.gross[0])} m³/h`
      : `蓄水量  ${format.format(m.storage * 1600)} m³`;
    if (reading.textContent !== label) reading.textContent = label;
    const narrow = width < 640, w = popup.offsetWidth, h = popup.offsetHeight;
    const gap = Math.min(height * .28, width * .235);
    if (x > width - w - gap - 10) right = false;
    else if (x < w + gap + 10) right = true;
    const top = narrow ? 87 : 91;
    const bottom = Math.max(top, height - (narrow ? 108 : 131) - h);
    const left = MathUtils.clamp(narrow ? x - w / 2 : right ? x + gap : x - gap - w, 10, width - w - 10);
    const above = narrow && y > bottom + h * .45;
    const py = MathUtils.clamp(narrow ? above ? y - h - 30 : bottom : y - h * (s.view >= 3 ? 1.18 : .9), top, bottom);
    popup.style.transform = `translate3d(${left}px,${py}px,0)`;
    positionLeader(leader, true, x, y, narrow ? left + w / 2 : right ? left : left + w,
      narrow ? (above ? py + h : py) : py + h * .6);
  };
}
