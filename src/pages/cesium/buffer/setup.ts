import {
  Cartesian2, Cartesian3, Cartographic, Color, ConstantPositionProperty, ConstantProperty, EllipsoidGeodesic,
  LabelStyle, ScreenSpaceEventHandler, ScreenSpaceEventType, type Entity, type Viewer,
} from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus } from "@/shared/cesium/effects/camera";

/** 圆面只用于示意；点是否入选按椭球测地距离判断，避免直接比较经纬度差。 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  let center = Cartographic.fromDegrees(114.3, 30.59);
  let radius = 25_000;
  let disposed = false;
  const points = Array.from({ length: 20 }, (_: unknown, index: number): Cartographic => Cartographic.fromDegrees(
    113.8 + (index % 5) * 0.25 + Math.sin(index * 2.1) * 0.045,
    30.23 + Math.floor(index / 5) * 0.24 + Math.cos(index) * 0.035,
  ));
  const region = viewer.entities.add({ position: Cartesian3.fromRadians(center.longitude, center.latitude), ellipse: {
    semiMajorAxis: radius, semiMinorAxis: radius, material: Color.CYAN.withAlpha(0.2), outline: true, outlineColor: Color.CYAN, height: 0,
  } });
  const origin = viewer.entities.add({ position: Cartesian3.fromRadians(center.longitude, center.latitude), point: { pixelSize: 12, color: Color.WHITE, outlineColor: Color.CYAN, outlineWidth: 3, disableDepthTestDistance: Infinity } });
  const markers = points.map((point: Cartographic, index: number): Entity => viewer.entities.add({
    name: `模拟站点 ${index + 1}`, position: Cartesian3.fromRadians(point.longitude, point.latitude, 20),
    point: { pixelSize: 9, color: Color.GRAY, outlineColor: Color.WHITE, outlineWidth: 1, disableDepthTestDistance: Infinity },
    label: { text: `${index + 1}`, font: "12px sans-serif", style: LabelStyle.FILL_AND_OUTLINE, outlineWidth: 3, pixelOffset: new Cartesian2(0, -19), disableDepthTestDistance: Infinity },
  }));
  const refresh = (): void => {
    if (disposed || viewer.isDestroyed()) return;
    const position = new ConstantPositionProperty(Cartesian3.fromRadians(center.longitude, center.latitude));
    region.position = position; origin.position = position;
    if (region.ellipse) {
      region.ellipse.semiMajorAxis = new ConstantProperty(radius);
      region.ellipse.semiMinorAxis = new ConstantProperty(radius);
    }
    let included = 0;
    const selected: number[] = [];
    markers.forEach((marker: Entity, index: number): void => {
      const distance = new EllipsoidGeodesic(center, points[index]).surfaceDistance;
      const inside = distance <= radius;
      if (inside) { included += 1; selected.push(index + 1); }
      if (marker.point) marker.point.color = new ConstantProperty(inside ? Color.LIME : Color.SLATEGRAY);
    });
    report(`半径 ${radius / 1000} km · 范围内 ${included}/${points.length} 个模拟站点${included > 0 ? `（${selected.join("、")}）` : ""}。按椭球距离筛选。点击地球可移动圆心。`);
    viewer.scene.requestRender();
  };
  const handler = new ScreenSpaceEventHandler(viewer.canvas);
  handler.setInputAction((event: ScreenSpaceEventHandler.PositionedEvent): void => {
    if (disposed || viewer.isDestroyed()) return;
    const position = viewer.camera.pickEllipsoid(event.position, viewer.scene.globe.ellipsoid);
    if (position) { center = Cartographic.fromCartesian(position); refresh(); }
  }, ScreenSpaceEventType.LEFT_CLICK);
  const reset = (): void => focus(viewer, .25, Cartesian3.fromRadians(center.longitude, center.latitude), 190_000, -1.3);
  refresh(); reset();
  const entities = [region, origin, ...markers];
  return { actions: [{ label: "定位缓冲范围", run: reset }], sliders: [{ id: "buffer-radius", label: "缓冲半径", min: 5, max: 80, step: 1, value: 25, unit: "km", onChange: (value: number): void => { radius = value * 1000; refresh(); } }], dispose: (): void => {
    if (disposed) return; disposed = true;
    if (!handler.isDestroyed()) handler.destroy();
    removeEntities(viewer, entities);
  } };
}
