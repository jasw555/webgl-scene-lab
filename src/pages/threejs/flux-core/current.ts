/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mesh, V } from "../../../shared/threejs/effects/fabric.ts";
import { createPipeFlow } from "../../../shared/threejs/effects/pipeFlow.ts";

interface StreamOptions {
  color: number;
  r: number;
  loops: number;
  sides?: number;
  soft?: boolean;
  steps?: number;
}

export function stream(parent: T.Group, paths: T.Vector3Tuple[][], options: StreamOptions):
  { seek(offset: number, gain?: number): void } {
  const effect = createPipeFlow(parent, paths, {
    color: options.color, radius: options.r, loops: options.loops,
    sides: options.sides ?? 7, tension: options.soft ? .46 : .04, steps: options.steps,
  });
  return { seek(offset: number, gain = 1): void { effect.seek(offset, gain, true); } };
}

export function mergePipes(parent: T.Group, paths: T.Vector3Tuple[][], radius: number, material: T.Material, sides = 7): void {
  const parts = paths.map((path: T.Vector3Tuple[]): T.TubeGeometry => new T.TubeGeometry(
    new T.CatmullRomCurve3(path.map(V), false, "catmullrom", .48), path.length * 4, radius, sides,
  ));
  mesh(parent, mergeGeometries(parts), material, 0, 0, 0, false);
  for (const part of parts) part.dispose();
}
