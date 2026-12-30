import { Cartesian2, Cartesian3, Color, Math as CesiumMath, Matrix4, Transforms, type Entity, type Viewer } from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus } from "@/shared/cesium/effects/camera";

/** 管道截面沿三维路径扫掠；负高程表达埋深，透明地球和相机碰撞开关均限定在本会话。 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const globe = viewer.scene.globe;
  const translucency = globe.translucency;
  const controller = viewer.scene.screenSpaceCameraController;
  const original = { enabled: translucency.enabled, front: translucency.frontFaceAlpha, back: translucency.backFaceAlpha, collision: controller.enableCollisionDetection, depth: globe.depthTestAgainstTerrain };
  translucency.enabled = true; translucency.frontFaceAlpha = 0.3; translucency.backFaceAlpha = 0.3;
  controller.enableCollisionDetection = false; globe.depthTestAgainstTerrain = true;
  const center = Cartesian3.fromDegrees(114.3, 30.59);
  const frame = Transforms.eastNorthUpToFixedFrame(center);
  const position = (x: number, y: number, z: number): Cartesian3 => Matrix4.multiplyByPoint(frame, new Cartesian3(x, y, z), new Cartesian3());
  const shape = Array.from({ length: 17 }, (_: unknown, index: number): Cartesian2 => new Cartesian2(Math.cos(index / 16 * CesiumMath.TWO_PI) * 9, Math.sin(index / 16 * CesiumMath.TWO_PI) * 9));
  const groups: { category: "water" | "power"; entities: Entity[] }[] = [];
  for (let index = 0; index < 5; index += 1) {
    const category = index < 3 ? "water" : "power";
    const depth = category === "water" ? -80 : -140;
    const color = category === "water" ? Color.CYAN : Color.ORANGE;
    const positions = index < 3
      ? [position(-620, -400 + index * 350, depth), position(0, -400 + index * 350, depth), position(580, -200 + index * 350, depth)]
      : [position(-330 + (index - 3) * 650, -650, depth), position(-330 + (index - 3) * 650, 620, depth)];
    const entities = [viewer.entities.add({ polylineVolume: { positions, shape, material: color, outline: true, outlineColor: color.withAlpha(0.5) } })];
    positions.forEach((point: Cartesian3, node: number): void => { entities.push(viewer.entities.add({ position: point,
      ellipsoid: { radii: new Cartesian3(16, 16, 16), material: color }, label: { text: `${category === "water" ? "供水" : "电力"}${index + 1}-${node + 1} · ${depth} m`, font: "11px sans-serif", pixelOffset: new Cartesian2(0, -20), disableDepthTestDistance: Infinity },
    })); });
    groups.push({ category, entities });
  }
  let disposed = false;
  let selected: "water" | "power" | "all" = "all";
  const filter = (category: typeof selected): void => {
    if (disposed || viewer.isDestroyed()) return;
    selected = category;
    groups.forEach((group): void => group.entities.forEach((entity: Entity): void => { entity.show = category === "all" || category === group.category; }));
    viewer.scene.requestRender();
    report(`${category === "all" ? "全部管线" : category === "water" ? "供水管线" : "电力管线"}。青色管线的标高为 −80 m，橙色为 −140 m。`);
  };
  filter("all"); focus(viewer, .2, position(0, 0, -80), 2300, -0.6);
  return { actions: [
    { label: "全部管线", pressed: (): boolean => selected === "all", run: (): void => filter("all") },
    { label: "供水管线", pressed: (): boolean => selected === "water", run: (): void => filter("water") },
    { label: "电力管线", pressed: (): boolean => selected === "power", run: (): void => filter("power") },
    { label: "地下视角", run: (): void => focus(viewer, .2, position(0, 0, -110), 700, -0.08) },
    { label: "地上总览", run: (): void => focus(viewer, .2, center, 2300, -0.6) },
  ], sliders: [{ id: "ground-alpha", label: "地表不透明度", min: 0.05, max: 1, step: 0.05, value: 0.3, onChange: (value: number): void => { if (disposed || viewer.isDestroyed()) return; translucency.frontFaceAlpha = value; translucency.backFaceAlpha = value; viewer.scene.requestRender(); } }], dispose: (): void => {
    if (disposed) return; disposed = true;
    if (!viewer.isDestroyed()) {
      translucency.enabled = original.enabled; translucency.frontFaceAlpha = original.front; translucency.backFaceAlpha = original.back;
      controller.enableCollisionDetection = original.collision; globe.depthTestAgainstTerrain = original.depth;
    }
    removeEntities(viewer, groups.flatMap((group): Entity[] => group.entities));
  } };
}
