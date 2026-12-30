import {
  Cartesian3, Cartographic, ClippingPlane, ClippingPlaneCollection, Color, Entity, HeadingPitchRange,
  Math as CesiumMath, Matrix4, PolygonHierarchy, Transforms, type Viewer,
} from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";

/** 四个裁剪平面在同一个 ENU 坐标架内定义；底面和侧壁只是独立的显示几何。 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const globe = viewer.scene.globe;
  const originalClipping = globe.clippingPlanes;
  const originalBackFaceCulling = globe.backFaceCulling;
  const origin = Cartesian3.fromDegrees(114.3, 30.59);
  const transform = Transforms.eastNorthUpToFixedFrame(origin);
  const helpers: Entity[] = [];
  let halfWidth = 15_000;
  let disposed = false;
  const clipping = new ClippingPlaneCollection({
    modelMatrix: transform,
    planes: [
      new ClippingPlane(new Cartesian3(1, 0, 0), -halfWidth),
      new ClippingPlane(new Cartesian3(-1, 0, 0), -halfWidth),
      new ClippingPlane(new Cartesian3(0, 1, 0), -halfWidth),
      new ClippingPlane(new Cartesian3(0, -1, 0), -halfWidth),
    ],
    unionClippingRegions: false,
    edgeColor: Color.ORANGE,
    edgeWidth: 2,
  });
  globe.clippingPlanes = clipping;
  globe.backFaceCulling = true;
  const status = (): void => report(`裁剪${clipping.enabled ? "已开启" : "已关闭"} · 范围 ${halfWidth * 2 / 1000} × ${halfWidth * 2 / 1000} km。示意剖坑深 4 km。`);
  const refresh = (): void => {
    removeEntities(viewer, helpers);
    for (let index = 0; index < clipping.length; index += 1) clipping.get(index).distance = -halfWidth;
    const corners = [
      new Cartesian3(-halfWidth, -halfWidth, 0), new Cartesian3(halfWidth, -halfWidth, 0),
      new Cartesian3(halfWidth, halfWidth, 0), new Cartesian3(-halfWidth, halfWidth, 0),
    ].map((point: Cartesian3): Cartographic => Cartographic.fromCartesian(Matrix4.multiplyByPoint(transform, point, new Cartesian3())));
    const top = corners.map((point: Cartographic): Cartesian3 => Cartesian3.fromRadians(point.longitude, point.latitude));
    const bottom = corners.map((point: Cartographic): Cartesian3 => Cartesian3.fromRadians(point.longitude, point.latitude, -4_000));
    helpers.push(viewer.entities.add({
      polygon: { hierarchy: new PolygonHierarchy(bottom), perPositionHeight: true, material: Color.fromCssColorString("#143c58") },
      show: clipping.enabled,
    }));
    helpers.push(viewer.entities.add({
      wall: {
        positions: [...top, top[0]], minimumHeights: [-4000, -4000, -4000, -4000, -4000], maximumHeights: [0, 0, 0, 0, 0],
        material: Color.fromCssColorString("#dd9858").withAlpha(0.85), outline: true, outlineColor: Color.ORANGE,
      },
      show: clipping.enabled,
    }));
    viewer.scene.requestRender();
    status();
  };
  const resetView = (): void => {
    viewer.camera.lookAt(origin, new HeadingPitchRange(CesiumMath.toRadians(25), CesiumMath.toRadians(-55), 100_000));
    viewer.camera.lookAtTransform(Matrix4.IDENTITY);
  };
  refresh();
  resetView();
  return {
    actions: [
      { label: "开启 / 关闭裁剪", pressed: (): boolean => clipping.enabled, run: (): void => { clipping.enabled = !clipping.enabled; refresh(); } },
      { label: "重置视角", run: resetView },
    ],
    sliders: [{
      id: "clip-width", label: "裁剪范围边长", min: 10, max: 60, step: 2, value: 30, unit: "km",
      onChange: (value: number): void => { halfWidth = value * 500; refresh(); },
    }],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (!viewer.isDestroyed() && !globe.isDestroyed()) {
        if (globe.clippingPlanes === clipping) globe.clippingPlanes = originalClipping;
        globe.backFaceCulling = originalBackFaceCulling;
      }
      if (!clipping.isDestroyed()) clipping.destroy();
      removeEntities(viewer, helpers);
    },
  };
}
