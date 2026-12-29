import { ArcType, Cartesian3, Cartographic, Color, type Entity, type Viewer } from "cesium";
import { assessSightline, PROFILE_END, PROFILE_START, sampleDemoTerrain } from "@/shared/cesium/terrainData";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { focusTerrain, configureTerrain, clear, marker } from "@/shared/cesium/effects/terrain";

/**
 * 在 ECEF 中连两端的直线，再把每个采样位置转回经纬度与椭球高程比较地形净空。
 * 拖动滑块时采样请求会重叠，generation 用来丢弃晚到的旧结果。
 */
export async function setup(viewer: Viewer, report: Reporter): Promise<ExampleSession> {
  const terrain = configureTerrain(viewer);
  let ends: Cartographic[];
  try { ends = await sampleDemoTerrain(terrain.provider, [PROFILE_START, PROFILE_END]); }
  catch (error: unknown) { terrain.dispose(); throw error; }
  if (viewer.isDestroyed()) { terrain.dispose(); return {}; }
  const entities: Entity[] = [];
  let observerHeight = 150;
  let targetHeight = 150;
  let generation = 0;
  let disposed = false;
  const recompute = async (): Promise<void> => {
    const request = ++generation;
    const start = Cartesian3.fromRadians(ends[0].longitude, ends[0].latitude, ends[0].height + observerHeight);
    const end = Cartesian3.fromRadians(ends[1].longitude, ends[1].latitude, ends[1].height + targetHeight);
    const ray = Array.from({ length: 129 }, (_: unknown, index: number): Cartesian3 => Cartesian3.lerp(start, end, index / 128, new Cartesian3()));
    const rayLocations = ray.map((position: Cartesian3): Cartographic => Cartographic.fromCartesian(position));
    const terrainSamples = await sampleDemoTerrain(terrain.provider, rayLocations);
    if (disposed || viewer.isDestroyed() || request !== generation) return;
    const result = assessSightline(rayLocations.map((point: Cartographic): number => point.height), terrainSamples.map((point: Cartographic): number => point.height));
    clear(viewer, entities);
    const split = result.firstBlocked ?? ray.length - 1;
    if (split > 0) entities.push(viewer.entities.add({ polyline: { positions: ray.slice(0, split + 1), width: 5, arcType: ArcType.NONE, material: Color.LIME, depthFailMaterial: Color.LIME.withAlpha(0.45) } }));
    if (result.firstBlocked !== null) entities.push(viewer.entities.add({ polyline: { positions: ray.slice(split), width: 5, arcType: ArcType.NONE, material: Color.ORANGERED, depthFailMaterial: Color.ORANGERED.withAlpha(0.7) } }));
    entities.push(marker(viewer, start, `A · 离地 ${observerHeight} m`, Color.LIME), marker(viewer, end, `B · 离地 ${targetHeight} m`, Color.ORANGE));
    report(`${result.firstBlocked === null ? "采样范围内未发现遮挡" : "红线从首个地形遮挡处开始"}。最小净空 ${result.minimumClearance.toFixed(0)} m。沿线取 129 点采样，较窄的山脊可能漏过。`);
    viewer.scene.requestRender();
  };
  const refresh = (): void => { if (!disposed && !viewer.isDestroyed()) void recompute().catch((error: unknown): void => { if (!disposed && !viewer.isDestroyed()) report(error instanceof Error ? error.message : "通视采样失败。"); }); };
  try { await recompute(); }
  catch (error: unknown) { terrain.dispose(); throw error; }
  focusTerrain(viewer);
  return { actions: [{ label: "重新分析", run: refresh }, { label: "重置视角", run: (): void => focusTerrain(viewer) }], sliders: [
    { id: "observer-height", label: "观察点离地", min: 50, max: 5000, step: 50, value: observerHeight, unit: "m", onChange: (value: number): void => { observerHeight = value; refresh(); } },
    { id: "target-height", label: "目标点离地", min: 50, max: 5000, step: 50, value: targetHeight, unit: "m", onChange: (value: number): void => { targetHeight = value; refresh(); } },
  ], dispose: (): void => { if (disposed) return; disposed = true; generation += 1; clear(viewer, entities); terrain.dispose(); } };
}
