import {
  Cartesian2, Cartesian3, Cartographic, Color, ConstantProperty, HeightReference, type Entity, type Viewer,
} from "cesium";
import { sampleDemoTerrain, terrainTransect } from "@/shared/cesium/terrainData";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { focusTerrain, configureTerrain, clear } from "@/shared/cesium/effects/terrain";

/** 点的 HeightReference 与折线的 clampToGround 是两条独立贴地路径，切换时须同时更新。 */
export async function setup(viewer: Viewer, report: Reporter): Promise<ExampleSession> {
  const terrain = configureTerrain(viewer);
  let samples: Cartographic[];
  try { samples = await sampleDemoTerrain(terrain.provider, terrainTransect(9)); }
  catch (error: unknown) { terrain.dispose(); throw error; }
  if (viewer.isDestroyed()) { terrain.dispose(); return {}; }
  let clamped = true;
  const positions = samples.map((point: Cartographic): Cartesian3 => Cartesian3.fromRadians(point.longitude, point.latitude, 3800));
  const line = viewer.entities.add({ polyline: { positions, clampToGround: true, width: 5, material: Color.CYAN } });
  const markers = positions.map((position: Cartesian3, index: number): Entity => viewer.entities.add({
    position, point: { pixelSize: 11, color: Color.ORANGE, heightReference: HeightReference.CLAMP_TO_GROUND, outlineColor: Color.WHITE, outlineWidth: 2 },
    label: { text: `贴地点 ${index + 1}`, font: "12px sans-serif", heightReference: HeightReference.CLAMP_TO_GROUND, pixelOffset: new Cartesian2(0, -22), disableDepthTestDistance: Infinity },
  }));
  const entities = [line, ...markers];
  const status = (): void => report(clamped
    ? "点和折线随山势起伏。切换后可与固定高程对照。"
    : "点和折线固定在椭球高程 3800 m。");
  focusTerrain(viewer); status();
  return { actions: [
    { label: "切换贴地 / 固定高程", pressed: (): boolean => clamped, run: (): void => {
      if (viewer.isDestroyed()) return;
      clamped = !clamped;
      if (line.polyline) line.polyline.clampToGround = new ConstantProperty(clamped);
      markers.forEach((entity: Entity): void => {
        const reference = new ConstantProperty(clamped ? HeightReference.CLAMP_TO_GROUND : HeightReference.NONE);
        if (entity.point) entity.point.heightReference = reference;
        if (entity.label) entity.label.heightReference = reference;
      });
      status(); viewer.scene.requestRender();
    } }, { label: "重置视角", run: (): void => focusTerrain(viewer) },
  ], dispose: (): void => { clear(viewer, entities); terrain.dispose(); } };
}
