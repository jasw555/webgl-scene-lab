export const views = ["车间全景", "车身焊装", "漆面喷涂", "车门装配", "座舱细节", "底盘合装", "整车质检"] as const;
export const primary = ["Q01", "W01", "P01", "D01", "", "M01", "Q02"];
export const speeds = [.5, 1, 2, 4];

export function showSteps(s: State): boolean {
  if (s.selected === "D01" || s.selected?.startsWith("F")) return true;
  return s.view === 3 && (!s.selected || s.selected.startsWith("V"));
}

// 车身和整车会跨工位移动，弹窗应指向它们当前所在的工位。
export function stationView(id: string, slot = 0): number {
  switch (id[0]) {
    case "D": case "F": return 3;
    case "W": return 1;
    case "P": return 2;
    case "B": return slot < 0 ? 1 : 2;
    case "S": return 4;
    case "M": case "C": case "L": return 5;
    case "V": return slot < 0 ? 3 : slot === 0 ? 5 : 6;
    default: return 6;
  }
}

export interface State {
  view: number;
  selected: string | null;
  running: boolean;
  tour: boolean;
  labels: boolean;
  speed: number;
  time: number;
  seek: number;
  focus: number;
}
export type Action =
  | { type: "view"; index: number }
  | { type: "pick"; id: string | null }
  | { type: "seek"; value: number }
  | { type: "toggle"; key: "running" | "labels" | "tour" }
  | { type: "reset"; reduced: boolean }
  | { type: "manual" | "next" | "escape" | "speed" | "reduce" };

export function initialState(reduced: boolean): State {
  return { view: 0, selected: null, running: !reduced, tour: false, labels: true, speed: 1, time: 7.2, seek: 0, focus: 0 };
}

export function change(s: State, action: Action): State {
  switch (action.type) {
    case "view": return action.index >= 0 && action.index < views.length
      ? { ...s, view: action.index, focus: s.focus + 1, selected: null, tour: false } : s;
    case "pick": return { ...s, selected: action.id, focus: s.focus + 1, tour: false };
    case "toggle":
      if (action.key === "tour") return { ...s, running: true, selected: null, tour: !s.tour, focus: s.focus + 1 };
      return { ...s, [action.key]: !s[action.key] };
    case "speed": return { ...s, speed: speeds[(speeds.indexOf(s.speed) + 1) % speeds.length] };
    case "seek": return { ...s, time: action.value, seek: s.seek + 1, running: false, tour: false };
    case "next": return s.tour && s.running ? { ...s, view: (s.view + 1) % views.length, focus: s.focus + 1 } : s;
    case "manual": return s.tour ? { ...s, tour: false } : s;
    case "escape": return { ...s, tour: false, selected: null, focus: s.focus + 1 };
    case "reduce": return { ...s, running: false, tour: false };
    case "reset": return { ...initialState(action.reduced), seek: s.seek + 1, focus: s.focus + 1 };
  }
}
