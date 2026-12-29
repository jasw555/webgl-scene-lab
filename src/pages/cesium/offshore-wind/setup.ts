import type { Viewer } from "cesium";
import { startFarm, type FarmSession } from "./state";

interface OffshoreSession {
  viewer: Viewer;
  farm: FarmSession;
  dispose: () => void;
}

export function setup(viewer: Viewer, _report: (message: string) => void, search: string): OffshoreSession {
  const farm = startFarm(viewer, search);
  return { viewer, farm, dispose: farm.dispose };
}
