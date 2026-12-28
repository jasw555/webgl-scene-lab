import type * as T from "three";

interface HydraulicsOptions {
  renderer: T.WebGLRenderer;
  plungeUrl: string;
  floodUrl: string;
  dropletsUrl: string;
  densityUrl: string;
  invalidate(): void;
}

type Surface = T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
export interface Hydraulics {
  lake: Surface;
  tail: Surface;
  surfaces: T.Object3D[];
  bays: { sheet: Surface; jet: Surface }[];
  update(time: number, head: number, openings: number[], flows: number[], height: number, reset: boolean): void;
  dispose(): void;
}

export interface Structures {
  pickables: T.Mesh[];
  gateGroups: T.Group[];
  waterline: { value: number };
}

export function makeSky(scene: T.Scene): void;
export function makeLandscape(scene: T.Scene, rock: T.Texture, trees: T.Texture, waterline: { value: number }): void;
export function buildStructures(scene: T.Scene, concrete: T.Texture): Structures;
export function buildHydraulics(scene: T.Scene, options: HydraulicsOptions): Hydraulics;
export function installHoists(scene: T.Scene, options: { url: string; onReady(): void }): {
  update(openings: number[]): void;
  dispose(): void;
};
export function installLevelBuoy(scene: T.Scene): {
  buoy: T.Group;
  update(level: number, time: number): void;
};
export function createWaterOptics(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera,
  surfaces: T.Object3D[]): {
  capture(now: number, width: number, height: number, epoch: number, assets: number): void;
  dispose(): void;
};
