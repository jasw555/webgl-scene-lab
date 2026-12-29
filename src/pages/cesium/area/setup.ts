import type { Cartesian3, Viewer } from "cesium";
import { measure } from "@/shared/cesium/effects/measurement";
import { formatArea, formatDistance, measureLocalPolygon, measureSurfaceDistance } from "@/shared/cesium/measurements";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";

export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const hint = "沿轮廓依次点选至少 3 个顶点，右键结束。边线请勿交叉，建议跨度在 100 km 以内。";
  return measure(viewer, report, "polygon", hint, (points: Cartesian3[]): string => {
    if (points.length < 3) return `${points.length} 个点 · 边线长 ${formatDistance(measureSurfaceDistance(points))}（至少 3 个顶点成面）`;
    const result = measureLocalPolygon(points);
    const scope = result.span > 100_000 ? "（跨度超过 100 km，投影误差会增大）" : "";
    return `${points.length} 个顶点 · 投影面积约 ${formatArea(result.area)}${scope}`;
  });
}
