import {
  ArcType, CallbackProperty, Cartesian2, Cartesian3, Cartographic, Color, Entity, LabelStyle, Math as CesiumMath,
  PolygonHierarchy, ScreenSpaceEventHandler, ScreenSpaceEventType, VerticalOrigin, type Viewer,
} from "cesium";
import { removeEntities } from "./entities";

export type SketchKind = "point" | "line" | "polygon";

export interface Sketch {
  points: Cartesian3[];
  preview: Cartesian3 | undefined;
  complete: boolean;
  clear: () => void;
  refresh: () => void;
  dispose: () => void;
}

export const ACCENT = Color.fromCssColorString("#62e4cb");

export function coordinates(position: Cartesian3): string {
  const value = Cartographic.fromCartesian(position);
  return `${CesiumMath.toDegrees(value.longitude).toFixed(5)}° E，${CesiumMath.toDegrees(value.latitude).toFixed(5)}° N`;
}

export function focus(viewer: Viewer, height: number = 160_000): void {
  viewer.camera.setView({
    destination: Cartesian3.fromDegrees(114.3, 30.59, height),
    orientation: { heading: 0, pitch: -CesiumMath.PI_OVER_TWO, roll: 0 },
  });
}

export function addVertex(viewer: Viewer, position: Cartesian3, text: string): Entity {
  return viewer.entities.add({
    position,
    point: { pixelSize: 10, color: ACCENT, outlineColor: Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
    label: {
      text, font: "13px sans-serif", fillColor: Color.WHITE,
      style: LabelStyle.FILL_AND_OUTLINE, outlineColor: Color.fromCssColorString("#0b1b31"), outlineWidth: 4,
      pixelOffset: new Cartesian2(0, -19), verticalOrigin: VerticalOrigin.BOTTOM,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  });
}

/** 统一拾取 WGS84 椭球，确保测量顶点、显示线和算法使用同一表面。 */
export function pickSurface(viewer: Viewer, position: Cartesian2): Cartesian3 | undefined {
  return viewer.camera.pickEllipsoid(position, viewer.scene.globe.ellipsoid);
}

/**
 * 草稿分为已确认顶点与鼠标预览点。CallbackProperty 只读取当前状态，
 * 不把预览点写回顶点数组，因此移动鼠标不会改变测量结果或撤销历史。
 */
export function createSketch(viewer: Viewer, getKind: () => SketchKind): Sketch {
  const vertices: Entity[] = [];
  let disposed = false;
  const sketch: Sketch = {
    points: [], preview: undefined, complete: false,
    clear: (): void => {
      if (disposed || viewer.isDestroyed()) return;
      sketch.points.length = 0;
      sketch.preview = undefined;
      sketch.complete = false;
      sketch.refresh();
    },
    refresh: (): void => {
      if (disposed || viewer.isDestroyed()) return;
      removeEntities(viewer, vertices);
      sketch.points.forEach((position: Cartesian3, index: number): void => {
        vertices.push(addVertex(viewer, position, `${index + 1}`));
      });
      viewer.scene.requestRender();
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      removeEntities(viewer, [...vertices, line, polygon]);
      vertices.length = 0;
      sketch.points.length = 0;
      sketch.preview = undefined;
    },
  };
  const currentPositions = (): Cartesian3[] =>
    sketch.preview && !sketch.complete ? [...sketch.points, sketch.preview] : [...sketch.points];
  const line = viewer.entities.add({
    polyline: {
      positions: new CallbackProperty((): Cartesian3[] => {
        const points = currentPositions();
        if (getKind() === "polygon" && points.length >= 3) points.push(points[0]);
        return points;
      }, false),
      show: new CallbackProperty((): boolean => getKind() !== "point" && currentPositions().length > 1, false),
      width: 3, material: ACCENT, arcType: ArcType.GEODESIC,
    },
  });
  const polygon = viewer.entities.add({
    polygon: {
      hierarchy: new CallbackProperty((): PolygonHierarchy => new PolygonHierarchy(currentPositions()), false),
      show: new CallbackProperty((): boolean => getKind() === "polygon" && currentPositions().length >= 3, false),
      material: ACCENT.withAlpha(0.24), height: 0,
    },
  });
  return sketch;
}

/** 独立事件处理器不覆盖 Viewer 默认控件；调用方必须在会话退出时 destroy。 */
export function attachSketchInput(
  viewer: Viewer,
  sketch: Sketch,
  onClick: (position: Cartesian3) => void,
  onFinish: () => void,
): ScreenSpaceEventHandler {
  const handler = new ScreenSpaceEventHandler(viewer.canvas);
  handler.setInputAction((event: ScreenSpaceEventHandler.PositionedEvent): void => {
    const position = pickSurface(viewer, event.position);
    if (position) onClick(position);
  }, ScreenSpaceEventType.LEFT_CLICK);
  handler.setInputAction((event: ScreenSpaceEventHandler.MotionEvent): void => {
    sketch.preview = sketch.points.length > 0 && !sketch.complete ? pickSurface(viewer, event.endPosition) : undefined;
    viewer.scene.requestRender();
  }, ScreenSpaceEventType.MOUSE_MOVE);
  handler.setInputAction(onFinish, ScreenSpaceEventType.RIGHT_CLICK);
  return handler;
}
