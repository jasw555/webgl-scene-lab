import { Cartesian3, Viewer } from "cesium";
import { addCityLabels } from "../../../shared/cesium/sampleData.ts";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer): ExampleSession {
  addCityLabels(viewer);
  return { actions: [{ label: "定位中国", run: (): void => { viewer.camera.flyTo({ destination: Cartesian3.fromDegrees(105, 30, 6_500_000) }); } }, { label: "全球视角", run: (): void => { viewer.camera.flyTo({ destination: Cartesian3.fromDegrees(105, 30, 22_000_000) }); } }] };
}
