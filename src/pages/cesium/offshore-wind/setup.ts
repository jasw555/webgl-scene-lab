import { createElement } from "react";
import type { Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";
import { OffshoreOverlay } from "./OffshoreOverlay";
import { startFarm } from "./state";

export function setup(viewer: Viewer, _report: (message: string) => void, search: string): ExampleSession {
  const session = startFarm(viewer, search);
  return { overlay: createElement(OffshoreOverlay, { viewer, session }), dispose: session.dispose };
}
