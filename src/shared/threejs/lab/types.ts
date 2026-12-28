import type * as T from "three";

export type Point = T.Vector3Tuple;
// 注视点、绕 Y 轴方位角、仰角、半径、垂直视场角（度）。
export type Pose = [number, number, number, number, number, number, number];
export interface Control {
  key: string;
  label: string;
  initial: number;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}
export interface State {
  view: number;
  t: number;
  paused: boolean;
  selected: number | null;
  values: Record<string, number>;
}
export interface Context {
  scene: T.Scene;
  renderer: T.WebGLRenderer;
  cam: T.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  compact: boolean;
  invalidate(): void;
  reduced(): boolean;
}
export interface Target {
  name: string;
  note: string;
  at: Point | (() => Point);
  radius: number;
  objects?: T.Object3D[];
  // 局部模型合批时允许用独立几何作为拾取面，大小为宽、高、深。
  box?: Point;
  visible?: () => boolean;
  view?: number;
  set?: Record<string, number>;
  pose?: (s: State) => Pose;
}
export interface Model {
  targets: Target[];
  frame(s: State, dt: number): void;
  camera(s: State): Pose;
  pick?(ray: T.Raycaster, click: boolean): number | null;
  resize?(): void;
  settings?: { exposure: number; bloom: number; ao: number };
  beforeRender?(): void;
  dispose?(): void;
}
export interface SceneSpec {
  title: string;
  english: string;
  views: string[];
  controls: Control[];
  defaults?: Record<string, number>;
  create(ctx: Context): Model;
  near?: number;
  far?: number;
  minDistance?: number;
  start?: number;
  timeline?: { min: number; max: number; rate: number; unit: string; cues?: [number, string][] };
  onControlView?(key: string, view: number): number;
  timeFor?(key: string, value: number): number | undefined;
  // 曝光、光晕、接触阴影。留空使用直接渲染。
  lens?: [number, number, number];
  onView?(view: number, values: Record<string, number>): void;
  onChange?(key: string, values: Record<string, number>): void;
}
