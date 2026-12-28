import { floorPlan, towers } from "./plan.ts";

export type Mode = "campus" | "stack" | "floor";
export interface BuildingState {
  mode: Mode;
  tower: number;
  level: number;
  popup: boolean;
  room: number | null;
  lightsOff: ReadonlySet<string>;
  day: boolean;
  labels: boolean;
  orbit: boolean;
  running: boolean;
  spread: number;
  revision: number;
}

export type Action =
  | { type: "tower"; index: number }
  | { type: "mode"; mode: Mode }
  | { type: "level"; level: number }
  | { type: "pick"; index: number | null }
  | { type: "toggle"; key: "day" | "labels" | "orbit" | "running" }
  | { type: "light" | "escape" | "dismiss" | "stop" | "interrupt" }
  | { type: "spread"; amount: number }
  | { type: "reset"; reduced: boolean };

export function initialState(reduced: boolean, revision = 0): BuildingState {
  return {
    mode: "campus", tower: 0, level: 12, popup: false, room: null, lightsOff: new Set(),
    day: false, labels: true, orbit: false, running: !reduced, spread: 1, revision,
  };
}

export function change(state: BuildingState, action: Action): BuildingState {
  const tower = towers[state.tower];
  const clear: BuildingState = { ...state, popup: false, room: null, orbit: false };
  switch (action.type) {
    case "reset": return initialState(action.reduced, state.revision + 1);
    case "stop": return { ...state, orbit: false, running: false };
    case "interrupt": return state.orbit ? { ...state, orbit: false } : state;
    case "toggle":
      if (action.key === "running") return { ...state, running: !state.running, orbit: false };
      if (action.key === "orbit") return { ...state, running: true, orbit: !state.orbit };
      return { ...state, [action.key]: !state[action.key] };
    case "tower": {
      const next = towers[action.index];
      if (!next) return state;
      return { ...clear, tower: action.index, mode: state.mode === "floor" ? "floor" : "stack",
        level: Math.min(next.n, state.level), spread: 1 };
    }
    case "mode": return { ...clear, mode: action.mode, spread: 1, revision: state.revision + 1 };
    case "spread": return { ...clear, spread: Math.min(1, Math.max(0, action.amount)) };
    case "level": {
      if (!Number.isInteger(action.level) || action.level < 1 || action.level > tower.n) return state;
      return { ...clear, level: action.level, popup: state.mode === "stack" };
    }
    case "pick":
      if (action.index === null) return { ...state, popup: false, room: null };
      if (state.mode === "campus") return change(state, { type: "tower", index: action.index });
      if (state.mode === "stack") return change(state, { type: "level", level: action.index + 1 });
      return action.index < 0 || action.index > 3 ? state : { ...clear, popup: true, room: action.index };
    case "light": {
      if (state.room === null) return state;
      const id = floorPlan(tower, state.level).rooms[state.room].id;
      const lightsOff = new Set(state.lightsOff);
      if (lightsOff.has(id)) lightsOff.delete(id);
      else lightsOff.add(id);
      return { ...state, lightsOff };
    }
    case "dismiss": return { ...state, room: null, popup: false };
    case "escape":
      if (state.popup) return change(state, { type: "dismiss" });
      return change(state, { type: "mode", mode: state.mode === "floor" ? "stack" : "campus" });
  }
}
