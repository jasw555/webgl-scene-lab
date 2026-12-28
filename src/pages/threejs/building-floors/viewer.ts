import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createCameraFocus } from "@/shared/threejs/effects/cameraFocus";
import { bindPicking } from "@/shared/threejs/effects/meshPicking";
import { createCampus, disposeScene } from "./campus";
import { createStack, type Stack } from "./stack";
import { interior, type Interior } from "./interior";
import { optics } from "./optics";
import { viewpoint } from "./camera";
import { floorPlan, towers } from "./plan";
import { createOverlays, type Overlays } from "./overlays";
import type { BuildingState, Action } from "./state";

export interface BuildingViewer {
  draw(state: BuildingState, reduced: boolean, width: number, height: number, dt: number): void;
  dispose(): void;
}

export function createViewer(
  renderer: T.WebGLRenderer, camera: T.Camera, ui: Overlays, dispatch: (action: Action) => void, invalidate: () => void,
): BuildingViewer {
  const canvas = renderer.domElement;
  const campus = createCampus();
  const u = campus.uniforms;
  const lens = optics(renderer);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.autoRotateSpeed = .76;
  const focus = createCameraFocus(camera.position, controls.target);
  const overlays = createOverlays(camera, ui);
  const pickable: T.Mesh[] = [];
  const owner = new Map<T.Object3D, number>();
  let stack: Stack | undefined;
  let inside: Interior | undefined;
  let anchors = campus.anchors;
  let previous: BuildingState | undefined;
  let elapsed = 2.5;
  let hovered: number | null = null;
  let remaining = 0;
  let spread = 0;
  let start = 0;
  let tween = 0;
  let viewWidth = 0;
  let viewHeight = 0;
  let lighting: boolean[] = [];
  const interrupt = (): void => { remaining = 0; focus.cancel(); dispatch({ type: "interrupt" }); };
  controls.addEventListener("start", interrupt);
  controls.addEventListener("change", invalidate);
  const unbind = bindPicking(canvas, camera, { pickable, owner },
    (index: number | null): void => dispatch({ type: "pick", index }),
    (index: number | null): void => {
      if (index === hovered) return;
      hovered = index;
      canvas.style.cursor = index !== null ? "pointer" : "grab";
      invalidate();
    });

  function clearDetail(): void {
    if (inside) {
      disposeScene(inside.scene, campus.materials);
      inside.occlusion.dispose();
      u.ambient.value = null;
      inside = undefined;
    }
    if (stack) {
      disposeScene(stack.scene, campus.materials);
      stack = undefined;
    }
  }

  function rebuild(state: BuildingState): void {
    clearDetail();
    hovered = null;
    canvas.style.cursor = "grab";
    pickable.length = 0;
    owner.clear();
    if (state.mode === "stack") {
      stack = createStack(state.tower, campus.materials);
      anchors = stack.floors.map(({ anchor }): T.Object3D => anchor);
      pickable.push(...stack.floors.map(({ proxy }): T.Mesh => proxy));
      spread = 0;
    } else if (state.mode === "floor") {
      inside = interior(campus.materials, u, state);
      anchors = inside.points.map((point: number[]): T.Object3D => {
        const anchor = new T.Object3D();
        anchor.position.fromArray(point);
        return anchor;
      });
      pickable.push(...inside.meshes);
    } else {
      anchors = campus.anchors;
      pickable.push(...campus.meshes);
    }
    pickable.forEach((mesh: T.Mesh, index: number): void => { owner.set(mesh, index); });
  }

  function frame(state: BuildingState, resized: boolean, reduced: boolean, changed: boolean): void {
    const room = state.room === null ? undefined : anchors[state.room].position;
    const { target, position } = viewpoint(state, viewWidth / viewHeight, room);
    controls.minDistance = state.mode === "campus" ? 146 : state.mode === "floor" ? 19 : 48;
    controls.maxDistance = Math.max(490, position.distanceTo(target) * 1.7);
    controls.minPolarAngle = .08;
    controls.maxPolarAngle = state.mode === "campus" ? 1.49 : 1.32;
    remaining = reduced || (resized && previous) ? 0 : .94;
    if (changed && !reduced) {
      // 进入独立剖面时先沿目标视轴稍稍拉远，避免从园区坐标直接飞穿楼板。
      controls.target.copy(target);
      const offset = position.clone().sub(target).multiplyScalar(state.mode === "floor" ? 1.31 : 1.08);
      camera.position.copy(target).add(offset.applyAxisAngle(T.Object3D.DEFAULT_UP, state.mode === "floor" ? -.16 : -.065));
    }
    focus.moveTo(position, target, remaining);
  }

  function draw(state: BuildingState, reduced: boolean, width: number, height: number, dt: number): void {
    if (!width || !height) return;
    const delta = Math.min(.1, Math.max(dt, 0));
    const resized = width !== viewWidth || height !== viewHeight;
    const changed = previous?.mode !== state.mode || previous.tower !== state.tower;
    const refresh = changed || (state.mode === "floor" && previous?.level !== state.level);
    if (refresh) rebuild(state);
    if (previous?.revision !== state.revision) hovered = null;
    if (resized) { viewWidth = width; viewHeight = height; lens.resize(); }
    if (refresh || resized || previous?.level !== state.level || previous?.room !== state.room ||
      previous?.popup !== state.popup || previous?.revision !== state.revision || previous?.spread !== state.spread) {
      frame(state, resized, reduced, changed);
    }
    if (state.mode === "campus" && state.revision !== previous?.revision) elapsed = 2.5;
    if (stack && (refresh || previous?.spread !== state.spread)) {
      start = spread;
      tween = 0;
    }
    if (reduced && remaining > 0) frame(state, false, true, false);
    if (state.running && state.mode === "campus") elapsed += delta;
    u.time.value = elapsed;
    u.pixels.value = canvas.height;
    u.inside.value = inside ? 1 : 0;
    u.selected.value = state.mode === "campus" ? hovered ?? -1 : -1;
    const daylight = Number(state.day);
    u.day.value = reduced ? daylight : T.MathUtils.damp(u.day.value, daylight, 4.8, delta);
    if (Math.abs(daylight - u.day.value) < .002) u.day.value = daylight;
    let pending = u.day.value !== daylight;
    if (stack) {
      tween = reduced ? 1 : Math.min(1, tween + delta / .92);
      spread = T.MathUtils.lerp(start, state.spread, T.MathUtils.smoothstep(tween, 0, 1));
      const sliding = stack.update(spread, state.level, delta, reduced);
      if (hovered !== null) stack.floors[hovered].rim.visible = true;
      pending ||= tween < 1 || sliding;
    } else if (inside) {
      if (state !== previous) lighting = floorPlan(towers[state.tower], state.level).rooms.map(({ id }): boolean => !state.lightsOff.has(id));
      inside.update({ room: state.room ?? hovered, lighting });
    } else {
      campus.move(elapsed);
    }

    focus.update(delta);
    remaining = Math.max(0, remaining - delta);
    controls.autoRotate = state.running && state.orbit && remaining === 0;
    controls.update(delta);
    camera.updateMatrixWorld();
    overlays(state, anchors, width, height);
    renderer.setRenderTarget(lens.target);
    renderer.render(inside?.scene ?? stack?.scene ?? campus.scene, camera);
    lens.finish(u.day.value, !!inside);
    previous = state;
    if (pending || remaining > 0 || controls.autoRotate || (state.running && state.mode === "campus")) invalidate();
  }

  function dispose(): void {
    unbind();
    controls.removeEventListener("start", interrupt);
    controls.removeEventListener("change", invalidate);
    controls.dispose();
    clearDetail();
    campus.dispose();
    lens.dispose();
  }
  return { draw, dispose };
}
