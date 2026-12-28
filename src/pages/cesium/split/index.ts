import { Color, GridImageryProvider, SplitDirection, Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer): ExampleSession {
  const grid = viewer.imageryLayers.addImageryProvider(new GridImageryProvider({ cells: 4, color: Color.CYAN.withAlpha(0.7), backgroundColor: Color.TRANSPARENT, glowColor: Color.TRANSPARENT }));
  grid.splitDirection = SplitDirection.RIGHT;
  viewer.scene.splitPosition = 0.5;
  return { sliders: [{ id: "split", label: "卷帘位置", min: 0, max: 1, step: 0.01, value: 0.5, onChange: (value: number): void => { viewer.scene.splitPosition = value; } }] };
}
