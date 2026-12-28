import type { PartId } from "./parts";

export interface ViewerState {
  selected: PartId | null;
  isolated: boolean;
  shell: boolean;
  labels: boolean;
  wire: boolean;
  flow: boolean;
  running: boolean;
  orbit: boolean;
  motion: { target: number; animate: boolean };
  revision: number;
}

export function initialState(reduced: boolean, revision = 0): ViewerState {
  return {
    selected: null, isolated: false, shell: true, labels: true,
    running: !reduced, wire: false, flow: false, orbit: false,
    motion: { target: 0, animate: true }, revision,
  };
}
