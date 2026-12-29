import {
  Cartesian3, Color, ConstantProperty, Entity, ScreenSpaceEventHandler,
  ScreenSpaceEventType, type Viewer,
} from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { ACCENT, addVertex, coordinates, focus, pickSurface } from "@/shared/cesium/effects/sketch";
import { removeEntities } from "@/shared/cesium/effects/entities";

interface City {
  name: string;
  longitude: number;
  latitude: number;
  role: string;
}

const CITIES: City[] = [
  { name: "武汉", longitude: 114.3054, latitude: 30.5931, role: "湖北省省会" },
  { name: "宜昌", longitude: 111.2865, latitude: 30.6919, role: "长江沿岸城市" },
  { name: "襄阳", longitude: 112.1224, latitude: 32.009, role: "汉江沿岸城市" },
  { name: "荆州", longitude: 112.2397, latitude: 30.3352, role: "江汉平原城市" },
  { name: "黄石", longitude: 115.0389, latitude: 30.1997, role: "鄂东沿江城市" },
];

function pickedEntity(value: unknown): Entity | undefined {
  if (typeof value !== "object" || value === null || !("id" in value)) return undefined;
  return value.id instanceof Entity ? value.id : undefined;
}

export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  focus(viewer, 780_000);
  const entities = CITIES.map((city: City): Entity =>
    addVertex(viewer, Cartesian3.fromDegrees(city.longitude, city.latitude), city.name),
  );
  const handler = new ScreenSpaceEventHandler(viewer.canvas);
  handler.setInputAction((event: ScreenSpaceEventHandler.PositionedEvent): void => {
    const picked: unknown = viewer.scene.pick(event.position);
    const entity = pickedEntity(picked);
    const index = entity ? entities.indexOf(entity) : -1;
    entities.forEach((item: Entity, itemIndex: number): void => {
      if (item.point) item.point.color = new ConstantProperty(itemIndex === index ? Color.ORANGE : ACCENT);
    });
    if (index >= 0) {
      const city = CITIES[index];
      report(`${city.name} · ${city.role}｜经度 ${city.longitude.toFixed(4)}°，纬度 ${city.latitude.toFixed(4)}°｜本地示例点位`);
    } else {
      const position = pickSurface(viewer, event.position);
      report(position ? `当前位置：${coordinates(position)}；点击城市点查看属性。` : "请点击地球表面或城市点。");
    }
    viewer.scene.requestRender();
  }, ScreenSpaceEventType.LEFT_CLICK);
  report("点击湖北城市点，读取本地属性并高亮；点击地球表面显示经纬度。");
  return {
    actions: [{ label: "定位湖北", run: (): void => focus(viewer, 780_000) }],
    dispose: (): void => {
      if (!handler.isDestroyed()) handler.destroy();
      removeEntities(viewer, entities);
    },
  };
}
