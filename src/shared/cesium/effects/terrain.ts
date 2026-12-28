import {
  Cartesian2, Cartesian3, Color, HeadingPitchRange, JulianDate, LabelStyle, Material, Matrix4, type Entity,
  type Viewer,
} from "cesium";
import { createDemoTerrain } from "../terrainData";

// Heightmap 不提供顶点法线，通过片元位置导数计算坡面明暗，并绘制 200 m 等高线。
const TERRAIN_RELIEF_SHADER = `
uniform sampler2D image;
czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float height = materialInput.height;
  vec3 ramp = czm_gammaCorrect(texture(image, vec2(clamp((height - 80.0) / 3320.0, 0.0, 1.0), 0.5))).rgb;
  vec3 surfaceDirection = normalize(cross(dFdx(materialInput.positionToEyeEC), dFdy(materialInput.positionToEyeEC)));
  if (dot(surfaceDirection, materialInput.positionToEyeEC) < 0.0) surfaceDirection = -surfaceDirection;
  float lighting = 0.35 + 0.65 * max(dot(surfaceDirection, czm_sunDirectionEC), 0.0);
  float contourDistance = abs(fract(height / 200.0 + 0.5) - 0.5) * 200.0;
  float pixelHeight = max(fwidth(height), 0.7);
  float contour = 1.0 - smoothstep(pixelHeight, pixelHeight * 2.0, contourDistance);
  material.diffuse = mix(ramp * lighting, ramp * 0.25, contour * 0.42);
  material.alpha = 1.0;
  return material;
}`;

export function focusTerrain(viewer: Viewer): void {
  if (viewer.isDestroyed()) return;
  viewer.camera.lookAt(Cartesian3.fromDegrees(111, 30, 1200), new HeadingPitchRange(0.15, -0.6, 56_000));
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);
  viewer.scene.requestRender();
}

/** 共享同一合成 DEM 和昼间高程材质；只保存被修改的 Viewer 状态，释放时逐项恢复。 */
export function configureTerrain(viewer: Viewer): { provider: ReturnType<typeof createDemoTerrain>; dispose: () => void } {
  const provider = createDemoTerrain();
  const scene = viewer.scene;
  const globe = scene.globe;
  const original = {
    provider: viewer.terrainProvider, material: globe.material, depth: globe.depthTestAgainstTerrain,
    lighting: globe.enableLighting, error: globe.maximumScreenSpaceError,
    time: JulianDate.clone(viewer.clock.currentTime), animate: viewer.clock.shouldAnimate,
  };
  const ramp = document.createElement("canvas");
  ramp.width = 128; ramp.height = 1;
  const context = ramp.getContext("2d");
  if (!context) throw new Error("无法创建合成地形色带。");
  const gradient = context.createLinearGradient(0, 0, 128, 0);
  ["#173d55", "#288d83", "#9cba7a", "#d3ae79", "#eef2e7"].forEach((color: string, index: number): void => gradient.addColorStop(index / 4, color));
  context.fillStyle = gradient; context.fillRect(0, 0, 128, 1);
  // Fabric 会缓存并深拷贝模板，DOM Canvas 只能在实例创建后赋给 uniform。
  const material = new Material({ fabric: { type: "TerrainRelief", uniforms: { image: Material.DefaultImageId }, source: TERRAIN_RELIEF_SHADER } });
  material.uniforms.image = ramp;
  viewer.terrainProvider = provider;
  globe.material = material;
  globe.depthTestAgainstTerrain = true;
  globe.enableLighting = true;
  globe.maximumScreenSpaceError = 1;
  viewer.clock.currentTime = JulianDate.fromIso8601("2026-06-21T02:00:00Z");
  viewer.clock.shouldAnimate = false;
  let disposed = false;
  scene.requestRender();
  return { provider, dispose: (): void => {
    if (disposed) return; disposed = true;
    if (!viewer.isDestroyed()) {
      viewer.terrainProvider = original.provider;
      globe.material = original.material;
      globe.depthTestAgainstTerrain = original.depth;
      globe.enableLighting = original.lighting;
      globe.maximumScreenSpaceError = original.error;
      viewer.clock.currentTime = original.time;
      viewer.clock.shouldAnimate = original.animate;
      scene.requestRender();
    }
    if (!material.isDestroyed()) material.destroy();
  } };
}

export function clear(viewer: Viewer, entities: Entity[]): void {
  if (!viewer.isDestroyed()) entities.forEach((entity: Entity): void => { viewer.entities.remove(entity); });
  entities.length = 0;
}

export function marker(viewer: Viewer, position: Cartesian3, name: string, color = Color.CYAN): Entity {
  return viewer.entities.add({ position, point: { pixelSize: 9, color, outlineColor: Color.WHITE, outlineWidth: 1 }, label: {
    text: name, font: "13px sans-serif", style: LabelStyle.FILL_AND_OUTLINE, outlineWidth: 3,
    pixelOffset: new Cartesian2(0, -20), disableDepthTestDistance: Infinity,
  } });
}
