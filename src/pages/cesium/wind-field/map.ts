import {
  Cartesian2, Cartesian3, Color, ConstantPositionProperty, ConstantProperty, ImageMaterialProperty,
  LabelStyle, PolylineDashMaterialProperty, Rectangle, type Entity, type Viewer,
} from "cesium";
import { bounds, eye, height, width, type Location } from "./field";

export const palette = ["#133c6a", "#1262a4", "#0897b4", "#21bf99", "#d7d648", "#ff942e", "#e84052", "#bb3885"];
const colors = palette.map((hex: string): number[] => Color.fromCssColorString(hex).toBytes());

function texture(grid: Float32Array): HTMLCanvasElement {
  const image = document.createElement("canvas");
  image.width = width; image.height = height;
  const ctx = image.getContext("2d");
  if (!ctx) throw new Error("无法生成风速图层。");
  const pixels = ctx.createImageData(width, height);
  for (let i = 0; i < grid.length / 2; i++) {
    const x = i % width, y = Math.floor(i / width);
    const speed = Math.hypot(grid[2 * i], grid[2 * i + 1]);
    const band = Math.min(colors.length - 1, speed / 8);
    const j = Math.min(colors.length - 2, Math.floor(band));
    for (let channel = 0; channel < 3; channel++) {
      const from = colors[j][channel];
      pixels.data[4 * i + channel] = from + (colors[j + 1][channel] - from) * (band - j);
    }
    const fade = Math.min(x, y, width - x - 1, height - y - 1, 23) / 23;
    pixels.data[4 * i + 3] = fade * Math.min(223, 80 + speed * 4.4);
  }
  ctx.putImageData(pixels, 0, 0);
  return image;
}

interface MapLayer {
  update: (data: Float32Array, hour: number) => void;
  sample: (point: Location) => void;
  dispose: () => void;
}

function position(point: Location): Cartesian3 {
  return Cartesian3.fromDegrees(point.lon, point.lat, 4500);
}

export function createMap(viewer: Viewer): MapLayer {
  const elements: Entity[] = [];
  const add = (options: Entity.ConstructorOptions): Entity => {
    const entity = viewer.entities.add(options);
    elements.push(entity);
    return entity;
  };
  const image = new ImageMaterialProperty({ transparent: true });
  add({ rectangle: {
    coordinates: Rectangle.fromDegrees(bounds.west, bounds.south, bounds.east, bounds.north),
    material: image, height: 1500, granularity: Math.PI / 360,
  } });
  const track = Array.from({ length: 25 }, (_: unknown, hour: number): Cartesian3 => position(eye(hour)));
  add({ polyline: { positions: track, width: 2,
    material: new PolylineDashMaterialProperty({ color: Color.WHITE.withAlpha(.8), dashLength: 12 }) } });
  for (let hour = 0; hour <= 24; hour += 6) {
    add({ position: track[hour], point: { pixelSize: 5, color: Color.WHITE, outlineWidth: 1, outlineColor: Color.BLACK } });
  }
  const shadow = Color.fromCssColorString("#07213b");
  const cities: [string, number, number][] = [
    ["香港", 114.17, 22.31], ["厦门", 118.08, 24.48], ["台北", 121.56, 25.04], ["马尼拉", 120.98, 14.59],
    ["那霸", 127.68, 26.21], ["上海", 121.47, 31.23], ["鹿儿岛", 130.56, 31.6], ["宿务", 123.89, 10.31],
  ];
  for (const [text, lon, lat] of cities) {
    add({ position: position({ lon, lat }), point: { pixelSize: 4, color: Color.WHITE },
      label: { text, font: "13px sans-serif", outlineWidth: 3, outlineColor: shadow,
        style: LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cartesian2(0, -14) } });
  }
  const center = add({ point: { pixelSize: 18, color: shadow.withAlpha(.38), outlineWidth: 2, outlineColor: Color.WHITE } });
  const probe = add({ point: { pixelSize: 10, color: Color.fromCssColorString("#ffe440"), outlineColor: shadow, outlineWidth: 2 },
    label: { text: "采样点", font: "bold 13px sans-serif", pixelOffset: new Cartesian2(0, -22),
      showBackground: true, backgroundColor: shadow.withAlpha(.85), backgroundPadding: new Cartesian2(6, 4) } });
  return {
    update(data: Float32Array, hour: number): void {
      image.image = new ConstantProperty(texture(data));
      center.position = new ConstantPositionProperty(track[hour]);
    },
    sample(point: Location): void { probe.position = new ConstantPositionProperty(position(point)); },
    dispose(): void { for (const item of elements) viewer.entities.remove(item); },
  };
}
