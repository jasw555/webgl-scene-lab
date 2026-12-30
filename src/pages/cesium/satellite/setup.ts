import {
  Cartesian2, Cartesian3, Color, ConstantPositionProperty, Material, PolylineCollection, type Viewer,
} from "cesium";
import { demoOrbitState } from "./orbitMath";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { removeEntities } from "@/shared/cesium/effects/entities";
import { focus, globeView } from "@/shared/cesium/effects/camera";

/** 连续位置逐帧更新，未来一圈轨迹每 60 模拟秒重建一次，避免每帧生成数百采样点。 */
export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  const lines = new PolylineCollection();
  viewer.scene.primitives.add(lines);
  let elapsed = 0;
  let speed = 100;
  let altitude = 700_000;
  let running = true;
  let following = false;
  let disposed = false;
  let previous = performance.now();
  let lastTrack = -Infinity;
  const initial = demoOrbitState(0, altitude);
  const satellite = viewer.entities.add({ position: initial.position, point: { pixelSize: 11, color: Color.WHITE, outlineColor: Color.CYAN, outlineWidth: 3 }, label: { text: "演示卫星", font: "14px sans-serif", pixelOffset: new Cartesian2(0, -23) } });
  const projection = viewer.entities.add({ position: initial.ground, point: { pixelSize: 9, color: Color.ORANGE }, label: { text: "地面投影", font: "12px sans-serif", pixelOffset: new Cartesian2(0, -21) } });
  const connector = lines.add({ positions: [initial.position, initial.ground], width: 1, material: Material.fromType("Color", { color: Color.WHITE.withAlpha(0.35) }) });
  const orbit = lines.add({ positions: [initial.position, initial.position], width: 2, material: Material.fromType("Color", { color: Color.CYAN.withAlpha(0.8) }) });
  const groundTrack = lines.add({ positions: [initial.ground, initial.ground], width: 2, material: Material.fromType("Color", { color: Color.ORANGE.withAlpha(0.7) }) });
  const update = (): void => {
    if (disposed || viewer.isDestroyed()) return;
    const state = demoOrbitState(elapsed, altitude);
    satellite.position = new ConstantPositionProperty(state.position);
    projection.position = new ConstantPositionProperty(state.ground);
    connector.positions = [state.position, state.ground];
    if (elapsed - lastTrack > 60 || elapsed < lastTrack) {
      // 地面轨迹使用足够密的顶点，避免长弦穿入椭球而被遮挡。
      const states = Array.from({ length: 721 }, (_: unknown, index: number) => demoOrbitState(elapsed + state.period * index / 720, altitude));
      orbit.positions = states.map((point): Cartesian3 => point.position);
      groundTrack.positions = states.map((point): Cartesian3 => Cartesian3.multiplyByScalar(point.ground, 1.00002, new Cartesian3()));
      lastTrack = elapsed;
    }
    if (following) focus(viewer, .2, state.position, 2_200_000, -0.7);
    viewer.scene.requestRender();
  };
  const status = (): void => report(`圆轨道倾角 55°，标称高度 ${altitude / 1000} km，周期 ${(demoOrbitState(0, altitude).period / 60).toFixed(1)} min，播放速度 ${speed}×。青线为轨道，橙线为地面投影。`);
  const removeFrame = viewer.scene.preUpdate.addEventListener((): void => {
    if (disposed || viewer.isDestroyed()) return;
    const now = performance.now(); const delta = Math.min((now - previous) / 1000, 0.1); previous = now;
    if (running) { elapsed += delta * speed; update(); }
  });
  update(); globeView(viewer); status();
  return { actions: [
    { label: "暂停 / 继续", pressed: (): boolean => running, run: (): void => { if (disposed) return; running = !running; previous = performance.now(); report(running ? "演示轨道已继续。" : "卫星与地面投影已暂停。"); } },
    { label: "跟随 / 全球", pressed: (): boolean => following, run: (): void => { if (disposed || viewer.isDestroyed()) return; following = !following; if (following) update(); else globeView(viewer); } },
    { label: "从头演示", run: (): void => { elapsed = 0; lastTrack = -Infinity; update(); } },
  ], sliders: [
    { id: "orbit-speed", label: "时间倍率", min: 20, max: 300, step: 10, value: 100, unit: "×", onChange: (value: number): void => { speed = value; status(); } },
    { id: "orbit-altitude", label: "标称轨道高度", min: 400, max: 1500, step: 50, value: 700, unit: "km", onChange: (value: number): void => { altitude = value * 1000; lastTrack = -Infinity; update(); status(); } },
  ], dispose: (): void => {
    if (disposed) return; disposed = true; removeFrame();
    removeEntities(viewer, [satellite, projection]);
    if (!viewer.isDestroyed()) viewer.scene.primitives.remove(lines);
    if (!lines.isDestroyed()) lines.destroy();
  } };
}
