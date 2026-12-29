import { Color, ColorMaterialProperty, ConstantProperty, GeoJsonDataSource, Viewer } from "cesium";
import { DEMO_CITIES, viewChina } from "../../../shared/cesium/sampleData.ts";
import type { ExampleSession } from "@/shared/cesium/types";

export async function setup(viewer: Viewer): Promise<ExampleSession> {
  const data = { type: "FeatureCollection", features: DEMO_CITIES.slice(0, 4).map((city) => ({
    type: "Feature", properties: { name: `${city.name}演示区域` },
    geometry: { type: "Polygon", coordinates: [[[city.longitude - 0.6, city.latitude - 0.4], [city.longitude + 0.6, city.latitude - 0.4], [city.longitude + 0.3, city.latitude + 0.4], [city.longitude - 0.5, city.latitude + 0.3], [city.longitude - 0.6, city.latitude - 0.4]]] },
  })) };
  const source = await GeoJsonDataSource.load(data, { fill: Color.TURQUOISE.withAlpha(0.75), stroke: Color.WHITE, strokeWidth: 2 });
  if (viewer.isDestroyed()) { source.entities.removeAll(); return {}; }
  await viewer.dataSources.add(source);
  // add 即使接收已完成的 DataSource 也返回 Promise；这一微任务期间 Viewer 仍可能退出。
  if (viewer.isDestroyed()) { source.entities.removeAll(); return {}; }
  for (const entity of source.entities.values) {
    if (entity.polygon) entity.polygon.extrudedHeight = new ConstantProperty(50_000);
  }
  viewChina(viewer);
  let warm = false;
  let disposed = false;
  return {
    actions: [{ label: "切换填充色", run: (): void => {
      if (disposed || viewer.isDestroyed()) return;
      warm = !warm;
      for (const entity of source.entities.values) if (entity.polygon) entity.polygon.material = new ColorMaterialProperty((warm ? Color.ORANGE : Color.TURQUOISE).withAlpha(0.75));
    } }],
    sliders: [{ id: "height", label: "拉伸高度", min: 0, max: 200_000, step: 5000, value: 50_000, unit: "m", onChange: (value: number): void => {
      if (disposed || viewer.isDestroyed()) return;
      for (const entity of source.entities.values) if (entity.polygon) entity.polygon.extrudedHeight = new ConstantProperty(value);
    } }],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (!viewer.isDestroyed()) { viewer.dataSources.remove(source, true); viewer.scene.requestRender(); }
      source.entities.removeAll();
    },
  };
}
