import { duration, panels } from "./mission.ts";

export type Subject = number | "aircraft";
export type View = "follow" | "overview" | "manual" | "focus";

export interface PatrolState {
  view: View;
  selected: Subject | null;
  running: boolean;
  speed: 1 | 2 | 4;
  thermal: boolean;
  beam: boolean;
  // 仅在定位时间时下发新指令。实际播放位置保存在场景内，避免每帧重渲染。
  seek: { time: number; until: number };
}

export type Action =
  | { type: "view"; view: "follow" | "overview" }
  | { type: "select"; id: Subject | null }
  | { type: "jump" | "replay"; index: number }
  | { type: "scrub"; time: number }
  | { type: "pause" | "play" | "manual" | "speed" | "thermal" | "beam" | "restart" }
  | { type: "reset"; reduced: boolean };

export function initialState(reduced: boolean): PatrolState {
  return { view: "follow", selected: null, running: !reduced, speed: 1,
    thermal: true, beam: true, seek: { time: 6.55, until: duration } };
}

export function change(s: PatrolState, a: Action): PatrolState {
  switch (a.type) {
    case "view": return { ...s, view: a.view, selected: null };
    case "manual": return { ...s, view: "manual" };
    case "select": {
      if (a.id === null) return { ...s, selected: null, view: s.view === "focus" ? "manual" : s.view };
      if (a.id !== "aircraft" && !panels[a.id]) return s;
      return { ...s, selected: a.id, view: "focus", running: a.id === "aircraft" && s.running };
    }
    case "jump":
    case "replay": {
      const panel = panels[a.index];
      if (!panel) return s;
      const play = a.type === "replay";
      const time = play ? Math.max(0, panel.contact - .55) : panel.peakContact;
      const until = play ? Math.min(duration, panel.peakContact + 1.45) : duration;
      return { ...s, selected: panel.index, view: "focus", seek: { time, until }, running: play, beam: true, thermal: true };
    }
    case "scrub": return { ...s, running: false, seek: { time: Math.max(0, Math.min(duration, a.time)), until: duration } };
    case "speed": return { ...s, speed: s.speed === 1 ? 2 : s.speed === 2 ? 4 : 1 };
    case "thermal": return { ...s, thermal: !s.thermal };
    case "beam": return { ...s, beam: !s.beam };
    case "pause": return { ...s, running: false };
    case "play": return { ...s, running: true };
    case "restart": return { ...s, view: "follow", selected: null, running: true, seek: { time: 0, until: duration } };
    case "reset": return initialState(a.reduced);
  }
}

export interface Playback { time: number; until: number }

export function advance(clock: Playback, state: PatrolState, previous: PatrolState | undefined, delta: number): boolean {
  if (state.seek !== previous?.seek) {
    clock.time = state.seek.time;
    clock.until = state.seek.until;
  } else if (state.running) {
    if (!previous.running && clock.time >= clock.until) {
      if (clock.time >= duration) clock.time = 0;
      clock.until = duration;
    }
    clock.time = Math.min(clock.until, clock.time + Math.min(delta, .15) * state.speed);
  }
  return state.running && clock.time >= clock.until;
}
