import { Cartesian3, Viewer } from "cesium";
import { addCityLabels, DEMO_CITIES, viewChina } from "@/shared/cesium/sampleData";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  addCityLabels(viewer);
  viewChina(viewer);
  return { actions: DEMO_CITIES.map((city) => ({ label: `飞往${city.name}`, run: (): void => {
    // 经纬度使用度、高度使用椭球高程 m；orientation 使用弧度，向南偏移相机后朝北俯视城市。
    viewer.camera.flyTo({ destination: Cartesian3.fromDegrees(city.longitude, city.latitude - 0.5, 100_000), orientation: { heading: 0, pitch: -0.95, roll: 0 }, duration: 1.5 });
    report(`${city.name} · ${city.longitude.toFixed(3)}°E / ${city.latitude.toFixed(3)}°N`);
  } })) };
}
