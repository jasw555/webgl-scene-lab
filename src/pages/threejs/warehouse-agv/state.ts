import type { SiteId } from "./sites";
import type { Phase } from "./transport";

export type Mode = "overview" | "top" | "follow" | "focus" | "manual";
export interface ViewerState {
  mode: Mode;
  selected: SiteId | null;
  running: boolean;
  automatic: boolean;
  day: boolean;
  labels: boolean;
  speed: number;
  revision: number;
  command: number;
}

export interface Handlers {
  select(id: SiteId | null): void;
  manual(): void;
  phase(phase: Phase): void;
  ready(): void;
  fail(): void;
}

export function initialState(reduced: boolean, revision = 0): ViewerState {
  return {
    mode: "overview", selected: null, automatic: true, running: !reduced,
    speed: 1, day: false, labels: true, command: 0, revision,
  };
}
