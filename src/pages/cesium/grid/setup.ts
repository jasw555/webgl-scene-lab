import { Color, GridImageryProvider, TileCoordinatesImageryProvider, Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer): ExampleSession {
  const grid = viewer.imageryLayers.addImageryProvider(new GridImageryProvider({ cells: 4, color: Color.CYAN.withAlpha(0.7), backgroundColor: Color.TRANSPARENT, glowColor: Color.TRANSPARENT }));
  const coordinates = viewer.imageryLayers.addImageryProvider(new TileCoordinatesImageryProvider());
  coordinates.show = false;
  return { actions: [
    { label: "切换瓦片坐标", pressed: (): boolean => coordinates.show, run: (): void => { coordinates.show = !coordinates.show; } },
    { label: "切换经纬网", pressed: (): boolean => grid.show, run: (): void => { grid.show = !grid.show; } },
  ] };
}
