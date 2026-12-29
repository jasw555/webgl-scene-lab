import type { Cartesian3, Viewer } from "cesium";
import { measure } from "@/shared/cesium/effects/measurement";
import { formatDistance, measureSurfaceDistance } from "@/shared/cesium/measurements";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";

export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const hint = "左键沿路线加点，右键结束。距离沿 WGS84 椭球表面累计。";
  return measure(viewer, report, "line", hint, (points: Cartesian3[]): string =>
    `${points.length} 个点 · 椭球距离 ${formatDistance(measureSurfaceDistance(points))}`);
}
