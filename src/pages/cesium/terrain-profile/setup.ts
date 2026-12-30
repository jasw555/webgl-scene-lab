import { ArcType, Cartesian3, Cartographic, Color, EllipsoidGeodesic, type Entity, type Viewer } from "cesium";
import { PROFILE_END, PROFILE_START, sampleDemoTerrain, terrainTransect, TERRAIN_SAMPLE_LEVEL } from "@/shared/cesium/terrainData";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { focusTerrain, configureTerrain, clear, marker } from "@/shared/cesium/effects/terrain";
import type { ExampleChart } from "./ProfileChart";

interface ProfileSession extends ExampleSession {
  chart?: ExampleChart;
}

const PROFILE_DISPLAY_OFFSET = 80;

/** L12 固定级别采样可重现；图表保留原值，线条的显示抬高与深度失败样式不参与计算。 */
export async function setup(viewer: Viewer, report: Reporter): Promise<ProfileSession> {
  const terrain = configureTerrain(viewer);
  let samples: Cartographic[];
  try { samples = await sampleDemoTerrain(terrain.provider, terrainTransect()); }
  catch (error: unknown) { terrain.dispose(); throw error; }
  if (viewer.isDestroyed()) { terrain.dispose(); return {}; }
  const distance = new EllipsoidGeodesic(PROFILE_START, PROFILE_END).surfaceDistance;
  const positions = samples.map((point: Cartographic): Cartesian3 => Cartesian3.fromRadians(point.longitude, point.latitude, point.height + PROFILE_DISPLAY_OFFSET));
  const entities: Entity[] = [viewer.entities.add({ polyline: { positions, width: 4, material: Color.ORANGE, depthFailMaterial: Color.ORANGE.withAlpha(0.4), arcType: ArcType.NONE } })];
  entities.push(marker(viewer, positions[0], "剖面起点 A"), marker(viewer, positions[positions.length - 1], "剖面终点 B"));
  const samplePoints = samples.filter((_: Cartographic, index: number): boolean => index % 8 === 0).map((point: Cartographic): Entity =>
    viewer.entities.add({ position: Cartesian3.fromRadians(point.longitude, point.latitude, point.height + PROFILE_DISPLAY_OFFSET + 5), point: { pixelSize: 5, color: Color.WHITE } }),
  );
  entities.push(...samplePoints);
  focusTerrain(viewer);
  const heights = samples.map((sample: Cartographic): number => sample.height);
  report(`剖线长 ${(distance / 1000).toFixed(2)} km，高程 ${Math.min(...heights).toFixed(0)}–${Math.max(...heights).toFixed(0)} m。地图上的线抬高了 ${PROFILE_DISPLAY_OFFSET} m，图表显示 L${TERRAIN_SAMPLE_LEVEL} 采样高程。`);
  return {
    chart: {
      title: "地形高程剖面", xLabel: "距离 / km", yLabel: "高程 / m",
      points: samples.map((sample: Cartographic, index: number) => ({ x: distance * index / (samples.length - 1) / 1000, y: sample.height })),
    },
    actions: [
      { label: "显示 / 隐藏采样点", pressed: (): boolean => samplePoints.every((point: Entity): boolean => point.show), run: (): void => { if (viewer.isDestroyed()) return; samplePoints.forEach((point: Entity): void => { point.show = !point.show; }); viewer.scene.requestRender(); } },
      { label: "重置视角", run: (): void => focusTerrain(viewer) },
    ],
    dispose: (): void => { clear(viewer, entities); terrain.dispose(); },
  };
}
