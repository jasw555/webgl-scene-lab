import { branches, types, type Frame, type View } from "./network.ts";

export type Target = number | "city" | "pump" | "basin";
export const views = ["地上地下", "街区全景", "支路追踪", "供水泵房", "雨水调蓄"] as const;
export interface State extends Omit<Frame, "t"> {
  lift: number;
  running: boolean;
  labels: boolean;
  tour: boolean;
  popup: boolean;
  focus: number;
  revision: number;
}
export type Action =
  | { type: "view"; view: View }
  | { type: "pick"; id: Target | null }
  | { type: "slider"; key: "lift" | "rain" | "demand"; value: number }
  | { type: "toggle"; key: "running" | "labels" | "tour" | "flow" }
  | { type: "reset"; reduced: boolean }
  | { type: "next" | "manual" | "escape" | "pause" | "close" };

export function initialState(reduced: boolean, revision = 0): State {
  return { view: 0, selected: 0, zone: 2, lift: 3.4, demand: 100, rain: 43, flow: true,
    running: !reduced, labels: true, tour: false, popup: false, focus: 0, revision };
}

function viewState(s: State, view: View): State {
  const selected = view === 3 ? 0 : view === 4 ? 2 : s.selected;
  return { ...s, selected, view, popup: view >= 2, focus: s.focus + 1, tour: false };
}

export function change(s: State, action: Action): State {
  switch (action.type) {
    case "view": return viewState(s, action.view);
    case "pick": {
      const id = action.id;
      if (id === null) return { ...s, popup: false, tour: false };
      if (id === "city") return viewState(s, 1);
      if (id === "pump") return viewState(s, 3);
      if (id === "basin") return viewState(s, 4);
      if (!Number.isInteger(id) || id < 0 || id >= types.length * branches.length) return s;
      return { ...viewState(s, 2), selected: Math.floor(id / branches.length), zone: id % branches.length };
    }
    case "slider": return { ...s, [action.key]: action.value, tour: false };
    case "toggle":
      if (action.key === "tour") return { ...s, tour: !s.tour, running: true, popup: false, focus: s.focus + 1 };
      return { ...s, [action.key]: !s[action.key] };
    case "escape": return s.popup ? { ...s, popup: false, tour: false } : viewState(s, 0);
    case "close": return { ...s, popup: false };
    case "manual": return s.tour ? { ...s, tour: false } : s;
    case "pause": return { ...s, running: false, tour: false };
    case "next": {
      if (!s.tour || !s.running) return s;
      const order: View[] = [1, 2, 3, 4, 0];
      return { ...viewState(s, order[s.view]), tour: true, popup: false };
    }
    // 首屏手动旋转不会切换视角，复位也要显式触发一次镜头聚焦。
    case "reset": return { ...initialState(action.reduced, s.revision + 1), focus: s.focus + 1 };
  }
}
