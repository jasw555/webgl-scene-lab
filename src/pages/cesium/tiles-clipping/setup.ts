import {
  Cartesian2, Cartesian3, Cesium3DTileset, ClippingPlane, ClippingPlaneCollection, Color, ConstantProperty,
  Math as CesiumMath, Matrix4, Plane, type Viewer,
} from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus } from "@/shared/cesium/effects/camera";

/** Tiles 根变换定义局部裁剪坐标；异步晚到的 tileset 尚未入集合，需主动 destroy。 */
export async function setup(viewer: Viewer, report: Reporter): Promise<ExampleSession> {
  const tileset = await Cesium3DTileset.fromUrl(`${import.meta.env.BASE_URL}cesium-demo/tileset.json`, { maximumScreenSpaceError: 4 });
  if (viewer.isDestroyed()) { tileset.destroy(); return {}; }
  viewer.scene.primitives.add(tileset);
  const clipPlane = new ClippingPlane(new Cartesian3(0, 0, 1), -55);
  const collection = new ClippingPlaneCollection({ planes: [clipPlane], edgeColor: Color.CYAN, edgeWidth: 2 });
  tileset.clippingPlanes = collection;
  let offset = 55;
  let angle = 0;
  let disposed = false;
  const origin = Matrix4.getTranslation(tileset.root.transform, new Cartesian3());
  const plane = viewer.entities.add({ position: origin, plane: {
    plane: new Plane(Cartesian3.UNIT_Z, -offset), dimensions: new Cartesian2(185, 185),
    material: Color.CYAN.withAlpha(0.13), outline: true, outlineColor: Color.CYAN,
  } });
  const refresh = (): void => {
    if (disposed || viewer.isDestroyed()) return;
    const radians = CesiumMath.toRadians(angle);
    const normal = new Cartesian3(Math.sin(radians), 0, Math.cos(radians));
    clipPlane.normal = normal; clipPlane.distance = -offset;
    if (plane.plane) plane.plane.plane = new ConstantProperty(new Plane(normal, -offset));
    report(`${collection.enabled ? "裁剪开启" : "裁剪关闭"} · 法线偏转 ${angle}° · 偏移 ${offset} m。青色矩形标出裁剪平面。`);
    viewer.scene.requestRender();
  };
  const reset = (): void => focus(viewer, .25, Matrix4.multiplyByPoint(tileset.root.transform, new Cartesian3(0, 0, 50), new Cartesian3()), 350, -0.55);
  const removeError = tileset.tileFailed.addEventListener((error: { message: string }): void => { if (!disposed && !viewer.isDestroyed()) report(`本地模型内容加载失败：${error.message}`); });
  refresh(); reset();
  return { actions: [
    { label: "裁剪开关", pressed: (): boolean => collection.enabled, run: (): void => { if (disposed || viewer.isDestroyed()) return; collection.enabled = !collection.enabled; plane.show = collection.enabled; refresh(); } },
    { label: "显示 / 隐藏平面", pressed: (): boolean => plane.show, run: (): void => { if (disposed || viewer.isDestroyed()) return; plane.show = !plane.show; viewer.scene.requestRender(); } },
    { label: "重置视角", run: reset },
  ], sliders: [
    { id: "tile-clip-offset", label: "平面偏移", min: -100, max: 140, step: 1, value: 55, unit: "m", onChange: (value: number): void => { offset = value; refresh(); } },
    { id: "tile-clip-angle", label: "法线偏转", min: 0, max: 180, step: 1, value: 0, unit: "°", onChange: (value: number): void => { angle = value; refresh(); } },
  ], dispose: (): void => {
    if (disposed) return; disposed = true; removeError();
    removeEntities(viewer, [plane]);
    if (!viewer.isDestroyed()) viewer.scene.primitives.remove(tileset);
    if (!tileset.isDestroyed()) tileset.destroy();
    if (!collection.isDestroyed()) collection.destroy();
  } };
}
