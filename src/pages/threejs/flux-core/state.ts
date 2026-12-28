import type { Frame, View } from "./model.ts";
import { numberOf, rackName } from "./model.ts";

export const views = ["机房总览", "机柜", "服务器", "芯片封装", "热场分布"] as const;
export const parts = ["互连芯片", "高带宽显存", "封装基板", "液冷盖板"] as const;
export interface Target { kind: "rack" | "slot" | "gpu" | "part" | "lid"; index: number }
export interface State extends Omit<Frame, "t"> {
  slot: number;
  gpu: number;
  part: number;
  pull: number;
  peel: number;
  aisle: boolean;
  popup: boolean;
  tour: boolean;
  labels: boolean;
  running: boolean;
  focus: number;
  revision: number;
}

export type Action =
  | { type: "view"; view: View }
  | { type: "pick"; target: Target | null }
  | { type: "cycle"; step: number }
  | { type: "adjust"; field: "pull" | "peel" | "load" | "flow"; value: number }
  | { type: "reset"; reduced: boolean }
  | { type: "back" | "next" | "inspect" | "advance" | "aisle" | "close" | "escape" | "manual" | "reduce" }
  | { type: "toggle"; key: "tour" | "running" | "labels" };

export function initialState(reduced: boolean): State {
  return { view: 0, rack: 20, slot: 4, gpu: 6, part: 0, pull: 100, peel: 100, load: 86, flow: 172,
    aisle: false, popup: false, tour: false, labels: true, running: !reduced, focus: 0, revision: 0 };
}

export function selection(s: State): Target {
  if (s.view === 1 && !s.aisle) return { kind: "slot", index: s.slot };
  if (s.view === 2) return s.pull < 30 ? { kind: "lid", index: 0 } : { kind: "gpu", index: s.gpu };
  if (s.view === 3) return { kind: "part", index: s.part };
  return { kind: "rack", index: s.rack };
}

export function nameOf(s: State): string {
  const { kind, index } = selection(s);
  switch (kind) {
    case "rack": return "机柜 " + rackName(index);
    case "slot": return "服务器 " + numberOf(index);
    case "gpu": return "GPU " + numberOf(index);
    case "lid": return "机箱顶盖";
    case "part": return parts[index];
  }
}

function show(s: State, view: View): State {
  return { ...s, view, popup: false, focus: s.focus + 1, aisle: false, tour: false };
}

function advance(s: State): State {
  if (s.view === 3) {
    const open = s.peel < 50;
    return { ...show(s, 3), peel: open ? 100 : 0, part: open ? 0 : 3 };
  }
  if (s.view === 2 && s.pull < 30) return { ...show(s, 2), pull: 100 };
  if (s.view === 2) return { ...show(s, 3), peel: 100, part: 0 };
  if (s.view === 1 && !s.aisle) return { ...show(s, 2), pull: 100 };
  return show(s, 1);
}

const counts = { rack: 32, slot: 10, gpu: 8, part: 4, lid: 1 };
function pick(s: State, target: Target): State {
  const { kind, index } = target;
  if (!Number.isInteger(index) || index < 0 || index >= counts[kind]) return s;
  const current = selection(s);
  if (s.view === 1 && kind === "rack") return show({ ...s, rack: index }, 1);
  if (kind !== current.kind) return s;
  if (kind === "lid" || (s.popup && current.index === index && s.view !== 3)) return advance(s);
  const next = { ...s, [kind]: index, popup: true, tour: false, focus: s.focus + 1 };
  if (kind === "part") next.peel = index === 3 ? 0 : 100;
  return next;
}

export function change(s: State, action: Action): State {
  switch (action.type) {
    case "view": return show(s, action.view);
    case "aisle": return { ...show(s, 1), aisle: !s.aisle };
    case "pick": return action.target ? pick(s, action.target) : { ...s, popup: false, tour: false };
    case "inspect": return pick({ ...s, popup: false }, selection(s));
    case "advance": return advance(s);
    case "cycle": {
      const { kind, index } = selection(s);
      if (kind === "lid") return advance(s);
      const size = counts[kind];
      return pick(s, { kind, index: (index + action.step + size) % size });
    }
    case "adjust": {
      const { field, value } = action;
      const next = { ...s, [field]: value, tour: false };
      if (field === "peel") next.part = value < 50 ? 3 : s.part === 3 ? 0 : s.part;
      if (field === "peel" || field === "pull") {
        if (s.popup) next.focus++;
        next.popup = false;
      }
      return next;
    }
    case "close": return { ...s, popup: false };
    case "escape":
      if (s.popup) return { ...s, popup: false };
      return change(s, { type: "back" });
    case "back": return show(s, s.aisle ? 1 : s.view === 3 ? 2 : s.view === 2 ? 1 : 0);
    case "toggle":
      if (action.key === "tour") return { ...s, tour: !s.tour, running: true, popup: false, focus: s.focus + 1 };
      return { ...s, [action.key]: !s[action.key] };
    case "next": {
      if (!s.tour || !s.running) return s;
      const route: View[] = [1, 2, 3, 4, 0];
      if (s.aisle) return { ...show(s, 1), tour: true };
      return { ...show(s, route[s.view]), aisle: s.view === 0, tour: true, pull: 100, peel: 100, part: 0 };
    }
    case "manual": return s.tour ? { ...s, tour: false } : s;
    case "reduce": return { ...s, running: false, tour: false };
    case "reset": return { ...initialState(action.reduced), focus: s.focus + 1, revision: s.revision + 1 };
  }
}
