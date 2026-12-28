import { Cartesian3, Color, ConstantProperty, ConstantPositionProperty, Viewer } from "cesium";
import { addCityLabels, DEMO_CITIES, viewChina } from "../../../shared/cesium/sampleData.ts";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer): ExampleSession {
  const bars = DEMO_CITIES.map((city) => ({ city, entity: viewer.entities.add({ name: `${city.name} · 演示值 ${city.value}`, position: Cartesian3.fromDegrees(city.longitude, city.latitude, city.value * 2500), box: { dimensions: new Cartesian3(60_000, 60_000, city.value * 5000), material: Color.fromHsl(city.value / 200, 0.75, 0.55, 0.95) } }) }));
  addCityLabels(viewer);
  viewChina(viewer);
  return { sliders: [{ id: "scale", label: "柱高比例", min: 0.2, max: 2, step: 0.1, value: 1, unit: "×", onChange: (value: number): void => {
    for (const { city, entity } of bars) {
      entity.position = new ConstantPositionProperty(Cartesian3.fromDegrees(city.longitude, city.latitude, city.value * 2500 * value));
      if (entity.box) entity.box.dimensions = new ConstantProperty(new Cartesian3(60_000, 60_000, city.value * 5000 * value));
    }
  } }] };
}
