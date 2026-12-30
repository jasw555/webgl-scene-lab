import { Cartesian2, Cartesian3, Math as GeoMath, ScreenSpaceEventType, type Viewer } from "cesium";
import { eye, generateField, inside, measurement, type Layer, type Location } from "./field";
import { createMap } from "./map";
import { createTrails } from "./particles";

interface Settings {
  hour: number;
  layer: Layer;
  point: Location;
  flow: boolean;
  replay: boolean;
}

export interface WindSession {
  read: () => Settings & { speed: number; bearing: number };
  subscribe: (action: () => void) => () => void;
  change: (next: Partial<Settings>) => void;
  focus: () => void;
  dispose: () => void;
}

export function setup(viewer: Viewer): WindSession {
  const { camera, scene } = viewer;
  const base = viewer.imageryLayers.get(0);
  const brightness = base.brightness;
  base.brightness = .58;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const initial: Settings = { hour: 12, layer: "近地面", point: { lon: 130.2, lat: 21.5 }, flow: !motion.matches, replay: false };
  const map = createMap(viewer);
  const trails = createTrails(viewer);
  let data = generateField(initial.hour, initial.layer);
  let state = { ...initial, ...measurement(data, initial.point) };
  let disposed = false, elapsed = 0, redraw = 0;
  const listeners = new Set<() => void>();

  function updateLayer(settings: Settings): void {
    map.update(data, settings.hour);
    trails.refresh(data, settings.hour);
    // 图像材质在渲染帧末上传；静止的地球也要再画一帧呈现新纹理。
    redraw = 2;
  }

  function change(next: Partial<Settings>): void {
    if (disposed) return;
    const settings = { ...state, ...next };
    if (settings.hour !== state.hour || settings.layer !== state.layer) {
      data = generateField(settings.hour, settings.layer);
      updateLayer(settings);
    }
    if (next.point) map.sample(next.point);
    if (next.replay !== undefined) elapsed = 0;
    state = { ...settings, ...measurement(data, settings.point) };
    scene.requestRender();
    listeners.forEach((action: () => void): void => action());
  }

  function focus(): void {
    const { lon, lat } = eye(state.hour);
    const w = viewer.canvas.clientWidth, h = viewer.canvas.clientHeight;
    const narrow = w < 480 || (w < 610 && h >= 480);
    const offset = narrow ? 0 : w < 840 ? 3.6 : 1.3;
    const altitude = narrow ? 2650000 : Math.max(2950000, 1750000 * w / Math.max(h, 1));
    camera.setView({ destination: Cartesian3.fromDegrees(lon + offset, lat - (narrow ? 3.3 : -.6), altitude) });
  }

  updateLayer(state);
  map.sample(state.point);
  focus();
  // 接管默认拾取，双击采样时避免 Viewer 同时追踪整片矩形图层。
  const event = viewer.screenSpaceEventHandler;
  const pick = event.getInputAction(ScreenSpaceEventType.LEFT_CLICK);
  const track = event.getInputAction(ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  event.removeInputAction(ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  event.setInputAction(({ position }: { position: Cartesian2 }): void => {
    const p = camera.pickEllipsoid(position, scene.globe.ellipsoid);
    if (!p) return;
    const coords = scene.globe.ellipsoid.cartesianToCartographic(p);
    const lon = GeoMath.toDegrees(coords.longitude);
    const lat = GeoMath.toDegrees(coords.latitude);
    if (inside(lon, lat)) change({ point: { lon, lat } });
  }, ScreenSpaceEventType.LEFT_CLICK);

  let previous = performance.now();
  const frame = scene.preUpdate.addEventListener((): void => {
    if (redraw > 0) { scene.requestRender(); redraw--; }
    const now = performance.now();
    if (now - previous < 30) return;
    const dt = Math.min(.09, (now - previous) / 1000);
    previous = now;
    if (document.hidden) return;
    if (state.replay) {
      elapsed += dt;
      if (elapsed >= 1.2) {
        elapsed -= 1.2;
        const hour = state.hour + 1;
        change(hour >= 24 ? { hour: 24, replay: false } : { hour });
      }
    }
    if (state.flow) trails.draw(dt);
  });
  const reduce = (): void => { if (motion.matches) change({ flow: false, replay: false }); };
  motion.addEventListener("change", reduce);
  return {
    change, focus, read: (): typeof state => state,
    subscribe(action: () => void): () => void {
      listeners.add(action);
      return (): void => { listeners.delete(action); };
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      frame();
      trails.dispose();
      motion.removeEventListener("change", reduce);
      listeners.clear();
      if (!viewer.isDestroyed()) {
        event.setInputAction(pick, ScreenSpaceEventType.LEFT_CLICK);
        event.setInputAction(track, ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
        base.brightness = brightness;
        map.dispose();
      }
    },
  };
}
