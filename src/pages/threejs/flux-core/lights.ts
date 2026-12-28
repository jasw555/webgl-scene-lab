/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { lightField } from "@/shared/threejs/effects/lightField";
import type { View } from "./model";

export function illuminate(scene: T.Scene, renderer: T.WebGLRenderer, compact: boolean): (view: View) => void {
  const fog = new T.FogExp2(0x102330, .017);
  scene.background = new T.Color(0x0d1a29);
  scene.fog = fog;
  lightField(scene);
  scene.environmentIntensity = 1.12;
  const sun = new T.DirectionalLight(0xc8faff, 2.85);
  sun.position.set(16, 25, 18);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  sun.shadow.bias = -.00016;
  sun.shadow.normalBias = .018;
  sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { near: .05, far: 68, left: -16, right: 16, top: 16, bottom: -16 });
  sun.shadow.camera.updateProjectionMatrix();
  const rim = new T.DirectionalLight(0x2994ff, 3.16);
  rim.position.set(-20, 9, -5);
  const light = new T.PointLight(0x59e2ff, 114, 24);
  light.position.set(2, 8, -4);
  const cold = new T.PointLight(0x59dcff, 55, 14);
  cold.position.set(-3, 3, 8);
  scene.add(new T.HemisphereLight(0xbbe1ff, 0x627082, 1.26), sun, sun.target, rim, light, cold);
  return (view: View): void => {
    const close = view === 2 || view === 3;
    fog.density = close ? .008 : view === 1 ? .029 : .0125;
    light.intensity = view === 1 ? 155 : 101;
    cold.intensity = close ? 68 : 34;
  };
}
