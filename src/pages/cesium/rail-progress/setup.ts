import {
  Cartesian2, Cartesian3, Color, HeadingPitchRange, LabelCollection, Material, Matrix4, PolylineCollection,
  ScreenSpaceEventType, Transforms, type Label, type Viewer,
} from "cesium";
import { endDay, modes, routeY, sectionX, sections, type Display } from "./schedule";
import { createRailModel, railMaterial } from "./mesh";
import { district } from "./district";
import { buildSection } from "./viaduct";

interface RailState {
  selected: number;
  mode: Display;
  day: number;
  playing: boolean;
}

export interface RailSession {
  read: () => RailState;
  subscribe: (action: () => void) => () => void;
  change: (next: Partial<RailState>) => void;
  select: (index: number) => void;
  focus: () => void;
  overview: () => void;
  dispose: () => void;
}

// 该锚点仅建立局部米制坐标系，线路、站区、工程事件均按本例独立生成。
const frame = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(121.42, 31.16, 8));
function world(x: number, y: number, z: number): Cartesian3 {
  return Matrix4.multiplyByPoint(frame, new Cartesian3(x, y, z), new Cartesian3());
}

function markers(labels: LabelCollection, lines: PolylineCollection): Label[] {
  return sections.map((_name: string, index: number): Label => {
    const x = sectionX(index);
    const position = world(x, routeY(x), 64);
    lines.add({ positions: [world(x, routeY(x), 5), position], width: 1.4, id: index + 1,
      material: Material.fromType("Color", { color: Color.fromCssColorString("#c1f7ff9e") }) });
    return labels.add({ position, id: index + 1, text: "0" + (index + 1), showBackground: true,
      font: "bold 14px sans-serif", backgroundPadding: new Cartesian2(7, 5), disableDepthTestDistance: Infinity });
  });
}

export function setup(viewer: Viewer): RailSession {
  const { camera, scene } = viewer;
  const imagery = viewer.imageryLayers.get(0);
  const visible = imagery.show, ground = scene.globe.baseColor;
  imagery.show = false;
  scene.globe.baseColor = Color.fromCssColorString("#304b62");
  const paint = railMaterial();
  const model = createRailModel([district(), ...sections.map(buildSection)], frame, paint);
  scene.primitives.add(model);
  const labels = new LabelCollection(), lines = new PolylineCollection();
  scene.primitives.add(lines);
  scene.primitives.add(labels);
  const marks = markers(labels, lines);
  const inactive = Color.fromCssColorString("#0a263fed"), active = Color.fromCssColorString("#76f2e4");
  const listeners = new Set<() => void>();
  let state: RailState = { selected: 2, day: 68, mode: "对比", playing: false };
  let disposed = false, elapsed = 0;
  let view: "focus" | "overview" | "manual" = "overview";

  function frameLine(): void {
    if (disposed || view === "manual") return;
    const w = viewer.canvas.clientWidth, h = viewer.canvas.clientHeight;
    const narrow = w < 480 || (w < 610 && h >= 480);
    if (!w || !h) return;
    const side = !narrow && (w < 970 || h < 630);
    const focus = view === "focus";
    const x = focus ? sectionX(state.selected) : 0;
    const available = side ? w - (w < 840 ? 252 : 312) : w;
    const heading = narrow || side ? -.23 : -.67;
    const pitch = focus ? .45 : h < 420 ? .47 : .67;
    const focal = Math.max(w, h) * Math.sqrt(3) / 2;
    const range = (focus ? 246 : 920) * focal / available;
    // 在相机右向与前向轴上分解屏幕留白，避免抬高航线时标段整体向右偏。
    const px = narrow ? w * .48 : side ? available * .49 : w * .41;
    const py = narrow ? h * (h < 350 ? .32 : .35) : side ? h * .55 : h * .5;
    const right = (px - w / 2) * range / focal;
    const forward = (h / 2 - py) * range / (focal * Math.sin(pitch));
    const east = x - right * Math.cos(heading) - forward * Math.sin(heading);
    const north = routeY(x) + right * Math.sin(heading) - forward * Math.cos(heading);
    const target = world(east, north, 12);
    camera.lookAt(target, new HeadingPitchRange(heading, -pitch, range - forward * Math.cos(pitch)));
    camera.lookAtTransform(Matrix4.IDENTITY);
    scene.requestRender();
  }

  function change(next: Partial<RailState>): void {
    if (disposed) return;
    state = { ...state, ...next };
    paint.uniforms.workDay = state.day;
    paint.uniforms.picture = modes.indexOf(state.mode);
    if (next.playing !== undefined) elapsed = 0;
    if (next.selected !== undefined) {
      marks.forEach((mark: Label, i: number): void => {
        mark.fillColor = i === state.selected ? inactive : Color.WHITE;
        mark.backgroundColor = i === state.selected ? active : inactive;
      });
      if (view === "focus") frameLine();
    }
    scene.requestRender();
    listeners.forEach((action: () => void): void => action());
  }

  const select = (selected: number): void => change({ selected });
  const manual = (): void => { view = "manual"; };
  viewer.canvas.addEventListener("pointerdown", manual);
  viewer.canvas.addEventListener("wheel", manual);
  const handler = viewer.screenSpaceEventHandler;
  const pick = handler.getInputAction(ScreenSpaceEventType.LEFT_CLICK);
  handler.setInputAction(({ position }: { position: Cartesian2 }): void => {
    const hit: unknown = scene.pick(position, 5, 5);
    if (!hit || typeof hit !== "object" || !("id" in hit)) return;
    if (typeof hit.id === "number" && hit.id >= 1 && hit.id <= sections.length) select(hit.id - 1);
  }, ScreenSpaceEventType.LEFT_CLICK);
  const resize = new ResizeObserver(frameLine);
  resize.observe(viewer.canvas);
  frameLine();
  change(state);

  // 播放只改变模拟日。全程复用构件与拾取 ID，暂停后恢复按需渲染。
  let previous = performance.now();
  const removeFrame = scene.preUpdate.addEventListener((): void => {
    const now = performance.now();
    const dt = Math.min(.1, (now - previous) / 1000);
    previous = now;
    if (!state.playing || document.hidden) return;
    elapsed += dt;
    if (elapsed >= .2) {
      elapsed -= .2;
      const day = state.day + 1;
      change(day >= endDay ? { day: endDay, playing: false } : { day });
    }
  });

  return {
    change, select,
    read: (): RailState => state,
    subscribe(action: () => void): () => void {
      listeners.add(action);
      return (): void => { listeners.delete(action); };
    },
    focus(): void { view = "focus"; frameLine(); },
    overview(): void { view = "overview"; frameLine(); },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      removeFrame();
      resize.disconnect();
      viewer.canvas.removeEventListener("pointerdown", manual);
      viewer.canvas.removeEventListener("wheel", manual);
      listeners.clear();
      if (!viewer.isDestroyed()) {
        handler.setInputAction(pick, ScreenSpaceEventType.LEFT_CLICK);
        imagery.show = visible;
        scene.globe.baseColor = ground;
        scene.primitives.remove(labels);
        scene.primitives.remove(lines);
        scene.primitives.remove(model);
      }
      if (!paint.isDestroyed()) paint.destroy();
    },
  };
}
