import { Color, GridImageryProvider, SplitDirection, type Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

export const initialPosition = 0.5;

interface SplitSession extends ExampleSession {
  setPosition: (value: number) => void;
}

export function setup(viewer: Viewer): SplitSession {
  const grid = viewer.imageryLayers.addImageryProvider(new GridImageryProvider({ cells: 4, color: Color.CYAN.withAlpha(0.7), backgroundColor: Color.TRANSPARENT, glowColor: Color.TRANSPARENT }));
  grid.splitDirection = SplitDirection.RIGHT;
  const setPosition = (value: number): void => { viewer.scene.splitPosition = value; };
  setPosition(initialPosition);
  return { setPosition };
}
