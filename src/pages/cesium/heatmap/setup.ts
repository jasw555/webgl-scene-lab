import { Cartesian3, Color, Rectangle, Viewer } from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer): ExampleSession {
  const cells = Array.from({ length: 225 }, (_, index: number) => {
    const x = index % 15;
    const y = Math.floor(index / 15);
    const value = Math.exp(-((x - 5) ** 2 + (y - 8) ** 2) / 22) * 0.85 + Math.exp(-((x - 11) ** 2 + (y - 4) ** 2) / 9) * 0.75;
    const entity = viewer.entities.add({ name: `模拟热度 ${(value * 100).toFixed(0)}`, rectangle: { coordinates: Rectangle.fromDegrees(110 + x * 0.18, 29 + y * 0.16, 110.17 + x * 0.18, 29.15 + y * 0.16), height: 0, extrudedHeight: value * 40_000, material: Color.fromHsl((1 - value) * 0.55, 0.9, 0.5, 0.8) } });
    return { value, entity };
  });
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(111.4, 27.6, 400_000), orientation: { heading: 0, pitch: -0.9, roll: 0 } });
  return { sliders: [{ id: "threshold", label: "最低热度", min: 0, max: 100, step: 1, value: 0, onChange: (value: number): void => { for (const cell of cells) cell.entity.show = cell.value * 100 >= value; } }] };
}
