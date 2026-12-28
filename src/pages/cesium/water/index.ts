import {
  Cartesian3, Color, Material, MaterialAppearance, GeometryInstance, Primitive, Rectangle, RectangleGeometry,
  type Viewer,
} from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus } from "@/shared/cesium/effects/camera";

/**
 * 原生 Water 使用法线纹理和帧计数表现波动，不修改水面几何。
 * ALL 顶点格式包含切线/副切线；Primitive 只拥有几何，Material 与水纹纹理须单独销毁。
 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const scene = viewer.scene;
  const originalRender = scene.requestRenderMode;
  const material = Material.fromType("Water", {
    normalMap: `${import.meta.env.BASE_URL}cesium/Assets/Textures/waterNormals.jpg`,
    baseWaterColor: Color.fromCssColorString("#146682"), blendColor: Color.fromCssColorString("#184c65"),
    frequency: 18, amplitude: 3, animationSpeed: 0.012, specularIntensity: 0.85,
  });
  const coordinates = Rectangle.fromDegrees(114.282, 30.578, 114.322, 30.604);
  const water = new Primitive({ geometryInstances: new GeometryInstance({ geometry: new RectangleGeometry({ rectangle: coordinates, height: 25, vertexFormat: MaterialAppearance.MaterialSupport.ALL.vertexFormat }) }), appearance: new MaterialAppearance({ material, materialSupport: MaterialAppearance.MaterialSupport.ALL, faceForward: true, translucent: false }), asynchronous: false });
  scene.primitives.add(water);
  scene.requestRenderMode = false;
  const shore = viewer.entities.add({ rectangle: { coordinates, height: 26, fill: false, outline: true, outlineColor: Color.fromCssColorString("#c6c1a0") } });
  const focusWater = (): void => focus(viewer, .2, Cartesian3.fromDegrees(114.302, 30.591, 25), 5100, -0.4);
  focusWater();
  report("水面高度固定。调整波纹后，可以看到水面高光随法线变化。");
  let disposed = false;
  const update = (name: "amplitude" | "frequency" | "animationSpeed", value: number): void => {
    if (disposed || viewer.isDestroyed()) return;
    material.uniforms[name] = value; scene.requestRender();
  };
  return { actions: [{ label: "重置视角", run: focusWater }], sliders: [
    { id: "water-amplitude", label: "法线波幅", min: 0.5, max: 8, step: 0.25, value: 3, unit: "×", onChange: (value: number): void => update("amplitude", value) },
    { id: "water-frequency", label: "波纹密度", min: 3, max: 60, step: 1, value: 18, unit: "×", onChange: (value: number): void => update("frequency", value) },
    { id: "water-speed", label: "波动速度", min: 0.2, max: 3, step: 0.1, value: 1, unit: "×", onChange: (value: number): void => update("animationSpeed", value * 0.012) },
  ], dispose: (): void => {
    if (disposed) return; disposed = true;
    if (!viewer.isDestroyed()) { scene.requestRenderMode = originalRender; scene.primitives.remove(water); }
    if (!water.isDestroyed()) water.destroy();
    if (!material.isDestroyed()) material.destroy();
    removeEntities(viewer, [shore]);
  } };
}
