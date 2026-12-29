import {
  Cartesian3, CustomHeightmapTerrainProvider, GeographicTilingScheme, HeadingPitchRange, Material,
  Math as CesiumMath, Matrix4, Viewer,
} from "cesium";
import type { ExampleSession } from "@/shared/cesium/types";

export function setup(viewer: Viewer, report: (message: string) => void): ExampleSession {
  const scene = viewer.scene;
  const original = { provider: viewer.terrainProvider, material: scene.globe.material, lighting: scene.globe.enableLighting, exaggeration: scene.verticalExaggeration };
  let material: Material | undefined;
  let disposed = false;
  const tilingScheme = new GeographicTilingScheme();
  const size = 48;
  viewer.terrainProvider = new CustomHeightmapTerrainProvider({
    width: size, height: size, tilingScheme,
    callback: (x: number, y: number, level: number): Float32Array => {
      const bounds = tilingScheme.tileXYToRectangle(x, y, level);
      const heights = new Float32Array(size * size);
      for (let row = 0; row < size; row += 1) {
        for (let column = 0; column < size; column += 1) {
          const longitude = CesiumMath.toDegrees(bounds.west + (bounds.east - bounds.west) * column / (size - 1));
          const latitude = CesiumMath.toDegrees(bounds.north - (bounds.north - bounds.south) * row / (size - 1));
          const radius = ((longitude - 111) / 0.15) ** 2 + ((latitude - 30) / 0.12) ** 2;
          heights[row * size + column] = 4800 * Math.exp(-radius) * (0.7 + 0.3 * Math.cos(longitude * 65) ** 2);
        }
      }
      return heights;
    },
  });
  viewer.scene.globe.enableLighting = true;
  // 高程色带让离线低分辨率底图下的山地起伏也清晰可辨。
  const ramp = document.createElement("canvas");
  ramp.width = 128;
  ramp.height = 1;
  const context = ramp.getContext("2d");
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 128, 0);
    ["#173b48", "#2c977e", "#a5bc75", "#d8b276", "#f2ede0"].forEach((color: string, index: number): void => gradient.addColorStop(index / 4, color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 1);
    material = Material.fromType("ElevationRamp", { image: ramp, minimumHeight: 0, maximumHeight: 4800 });
    viewer.scene.globe.material = material;
  }
  const target = Cartesian3.fromDegrees(111, 30, 1800);
  const focus = (): void => {
    if (viewer.isDestroyed()) return;
    viewer.camera.lookAt(target, new HeadingPitchRange(CesiumMath.toRadians(20), CesiumMath.toRadians(-35), 60_000));
    viewer.camera.lookAtTransform(Matrix4.IDENTITY);
    viewer.scene.requestRender();
  };
  focus();
  report("合成山地；色带表示 0–4800 m 高程，拖动滑块观察夸张效果。");
  return {
    actions: [{ label: "重置视角", run: focus }],
    sliders: [{ id: "exaggeration", label: "地形夸张", min: 1, max: 6, step: 0.1, value: 1, unit: "×", onChange: (value: number): void => { if (disposed || viewer.isDestroyed()) return; scene.verticalExaggeration = value; scene.requestRender(); } }],
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      if (!viewer.isDestroyed()) {
        viewer.terrainProvider = original.provider;
        scene.globe.material = original.material;
        scene.globe.enableLighting = original.lighting;
        scene.verticalExaggeration = original.exaggeration;
        scene.requestRender();
      }
      // Globe 只引用外部 Material，销毁 Viewer 也不会替调用者释放其色带纹理。
      if (material && !material.isDestroyed()) material.destroy();
    },
  };
}
