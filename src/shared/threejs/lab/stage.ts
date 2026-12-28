import * as T from "three";
import { Fabric } from "../effects/fabric.ts";
import type { Context, Model, Point, Pose, State, Target } from "./types.ts";

// 将保留的程序化场景模块限制在渲染边界内。每次装载独享时钟、材质库和模拟样本。
export interface Parameters {
  t: number;
  view: number;
  paused: boolean;
  selected: number | null;
  compact: boolean;
  [key: string]: number | boolean | null;
}
export type Sample = (state: Parameters) => unknown;
export interface Stage {
  nodes?: Record<string, T.Object3D | T.Object3D[]>;
  camera(state: Parameters, sample: unknown, aspect: number): Pose;
  frame(state: Parameters, sample: unknown, dt: number, pose: Pose): void;
  resize?(w: number, h: number): void;
  dispose?(): void;
  point?(sample: unknown): Point;
  pickLamp?(ray: T.Raycaster, sample: unknown, click: boolean): boolean;
}
interface StageContext extends Context {
  display: T.WebGLRenderer;
  settings: { exposure: number; bloom: number; ao: number };
  pixels: { value: number };
  fabric: Fabric;
  assets: T.Texture[];
  texture?: (id: string) => T.Texture;
  cheap: boolean;
  embedded: boolean;
}
export type StageFactory = (ctx: StageContext, initial: Parameters) => Stage;
interface Source {
  create: StageFactory;
  sample: Sample;
}
export interface StageOptions {
  params?: (state: Parameters) => void;
  texture?: (id: string) => T.Texture;
  targets: (stage: Stage, point: () => Point) => Target[];
}
export function nodes(stage: Stage, key: string): T.Object3D[] {
  const obj = stage.nodes?.[key];
  if (!obj) throw new Error("未找到场景部件 " + key);
  return Array.isArray(obj) ? obj : [obj];
}
export function follow(object: T.Object3D, height: number = 0): () => Point {
  const position = new T.Vector3();
  return (): Point => {
    object.getWorldPosition(position);
    return [position.x, position.y + height, position.z];
  };
}

export function buildStage(ctx: Context, source: Source, options: StageOptions): Model {
  const settings = { exposure: .9, bloom: .2, ao: 1.05 };
  const pixels = { value: ctx.canvas.height };
  const assets: T.Texture[] = [];
  const s: Parameters = { t: 0, paused: false, compact: ctx.compact, view: 0, selected: null };
  const stage = source.create({ ...ctx, pixels, settings, assets, display: ctx.renderer,
    cheap: ctx.compact, embedded: true, fabric: new Fabric(), texture: options.texture }, s);
  let data: unknown, pose: Pose;
  const targets = options.targets(stage, (): Point => stage.point?.(data) ?? [0, 0, 0]);
  return {
    targets, settings,
    camera(state: State): Pose {
      Object.assign(s, state.values);
      s.view = state.view;
      s.selected = state.selected;
      s.paused = state.paused;
      s.compact = ctx.canvas.clientWidth < 700;
      s.t = state.t;
      options.params?.(s);
      data = source.sample(s);
      pose = stage.camera(s, data, ctx.cam.aspect);
      return pose;
    },
    frame(_state: State, dt: number): void { stage.frame(s, data, dt, pose); },
    pick(ray: T.Raycaster, click: boolean): number | null {
      return stage.pickLamp?.(ray, data, click) ? 0 : null;
    },
    resize(): void {
      pixels.value = ctx.canvas.height;
      stage.resize?.(ctx.canvas.width, ctx.canvas.height);
    },
    dispose(): void {
      stage.dispose?.();
      for (const asset of assets) asset.dispose();
    },
  };
}
