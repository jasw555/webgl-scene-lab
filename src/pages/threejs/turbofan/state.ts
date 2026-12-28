import { clamp } from "../../../shared/threejs/effects/math.ts";

export const layouts = ["整机", "剖切", "拆解"];
export const shots = [
  { id: -1, title: "总览", short: "SYSTEM" },
  { id: 0, title: "风扇", short: "FAN" },
  { id: 2, title: "压气机", short: "HPC" },
  { id: 3, title: "燃烧室", short: "BURNER" },
  { id: 5, title: "尾喷管", short: "NOZZLE" },
];
export const parts = [
  { name: "风扇", short: "FAN", note: "前级风扇推动空气，一部分进入核心机，其余沿外涵流过。" },
  { name: "低压压气机", short: "LPC", note: "三级增压叶片与风扇共用低压轴，将气流送入高压段。" },
  { name: "高压压气机", short: "HPC", note: "八级动叶与静叶交替排列，逐级压缩进入燃烧室的空气。" },
  { name: "环形燃烧室", short: "BURNER", note: "燃油与压缩空气混合燃烧，高温气体从环形通道流向涡轮。" },
  { name: "高低压涡轮", short: "TURBINE", note: "前两级驱动高压轴，后四级通过同心低压轴带动风扇和增压级。" },
  { name: "尾喷管", short: "NOZZLE", note: "核心气流穿过尾锥与喷管之间的环形通道，向后加速排出。" },
];
export const banks = ["进气", "风扇后", "压气", "燃烧", "涡轮", "排气"];

export interface State {
  layout: number;
  throttle: number;
  spread: number;
  view: number;
  selected: number | null;
  probe: number | null;
  running: boolean;
  tour: boolean;
  air: boolean;
  labels: boolean;
  only: boolean;
  focus: number;
  revision: number;
}

export type Action =
  | { type: "pick"; id: number | null }
  | { type: "view"; id: number }
  | { type: "layout" | "spread" | "throttle"; value: number }
  | { type: "probe"; value: number | null }
  | { type: "reset"; reduced: boolean }
  | { type: "pause" | "manual" | "next" | "tour" | "labels" | "air" | "escape" | "only" | "reduce" };

export function initialState(reduced: boolean): State {
  return { layout: 1, throttle: 74, spread: 78, view: -1, selected: null,
    probe: null, running: !reduced, tour: false, air: true, labels: false,
    only: false, focus: 0, revision: 0 };
}

function aim(s: State, view: number): State {
  const layout = view > 0 && view < 5 && s.layout === 0 ? 1 : s.layout;
  return { ...s, layout, view, selected: null, probe: null, only: false, tour: false, focus: s.focus + 1 };
}

export function change(s: State, action: Action): State {
  switch (action.type) {
    case "pick":
      if (action.id === null) return s.probe !== null ? aim(s, -1) : { ...s, tour: false, only: false, selected: null };
      return { ...aim(s, action.id), selected: action.id, only: s.only };
    case "view": return aim(s, action.id);
    case "escape": return s.selected !== null || s.probe !== null
      ? change(s, { type: "pick", id: null }) : aim(s, -1);
    case "only": return s.selected === null ? s : { ...s, only: !s.only, focus: s.focus + 1 };
    case "throttle": return { ...s, throttle: clamp(action.value, 0, 100) };
    case "layout": return { ...aim(s, -1), layout: action.value, labels: action.value !== 0 && s.labels };
    case "spread": return { ...(s.layout === 2 ? s : aim(s, -1)), layout: 2, spread: clamp(action.value, 0, 100) };
    case "air": return { ...s, air: !s.air };
    case "labels": return s.labels && s.view === -1 && s.probe === null ? { ...s, labels: false } : { ...aim(s, -1), layout: Math.max(1, s.layout), labels: true };
    case "probe":
      if (action.value === null) return aim(s, -1);
      return { ...(s.probe === null ? aim(s, -1) : s), layout: Math.max(1, s.layout), probe: clamp(action.value, 0, 5) };
    case "pause": return { ...s, running: !s.running };
    case "tour": return s.tour ? { ...s, tour: false } : { ...aim(s, -1), tour: true, running: true };
    case "next": {
      if (!s.tour || !s.running) return s;
      const next = (shots.findIndex((shot): boolean => shot.id === s.view) + 1) % shots.length;
      return { ...aim(s, shots[next].id), tour: true };
    }
    case "manual": return s.tour ? { ...s, tour: false } : s;
    case "reduce": return { ...s, tour: false, running: false };
    case "reset": return { ...initialState(action.reduced), focus: s.focus + 1, revision: s.revision + 1 };
  }
}
