import type * as T from "three";

export type Point = T.Vector3Tuple;
// 注视点、绕 Y 轴方位角、仰角、半径、垂直视场角（度）。
export type Pose = [number, number, number, number, number, number, number];
export interface State<Values = Record<string, number>> {
  view: number;
  t: number;
  paused: boolean;
  selected: number | null;
  values: Values;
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
// 仅描述渲染和初始状态。控件、事件与参数联动由页面决定。
export interface SceneOptions<Values extends Record<string, number>> {
  title: string;
  initial: Values;
  create(ctx: Context): Model;
  near?: number;
  far?: number;
  minDistance?: number;
  start?: number;
  timeline?: Timeline;
  // 曝光、光晕、接触阴影。留空使用直接渲染。
  lens?: [number, number, number];
  onView?(view: number, values: Values): void;
}

export interface Timeline {
  min: number;
  max: number;
  rate: number;
  unit: string;
  cues?: [number, string][];
}
