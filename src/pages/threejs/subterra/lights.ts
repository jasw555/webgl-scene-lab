/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { lightField } from "@/shared/threejs/effects/lightField";
import { mesh } from "../../../shared/threejs/effects/fabric.ts";
import type { Context } from "./network";

function ground(ctx: Context): void {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying vec2 loc;
 void main(){loc=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 loc;
 void main(){
  vec2 q=loc*.17;
  vec2 d=abs(fract(q-.5)-.5)/max(vec2(.0001),fwidth(q));
  float g=1.-smoothstep(.0,.93,min(d.x,d.y));
  float fade=exp(-length(loc)*.013);
  vec3 c=vec3(.001,.005,.012)+fade*vec3(.003,.036,.056);
  c+=fade*g*vec3(.034,.107,.127);
  gl_FragColor=vec4(c,1.);
 }`,
  });
  const plane = mesh(ctx.scene, new T.PlaneGeometry(1800, 1800), mat, 0, -15.07, 0, false);
  plane.rotation.x = -Math.PI / 2;
}

export function illuminate(ctx: Context, renderer: T.WebGLRenderer, compact: boolean): void {
  const { scene } = ctx;
  lightField(scene);
  scene.environmentIntensity = .368;
  scene.background = new T.Color(0x04121e);
  ground(ctx);
  const sun = new T.DirectionalLight(0xffefdc, 2.46);
  sun.position.set(-21, 61, 31);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  sun.shadow.bias = -.00016;
  sun.shadow.normalBias = .043;
  sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { near: .05, far: 158, left: -43, right: 43, top: 43, bottom: -43 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const ambient = new T.HemisphereLight(0x9ccdfc, 0x5288ae, 0.78);
  scene.add(ambient);
  const cold = new T.DirectionalLight(0x5097ff, 1.83);
  cold.position.set(21, 7, -24);
  scene.add(cold);
  const glow = new T.PointLight(0x009aff, 156, 18, 1.68);
  glow.position.set(-21, -0.5, 14);
  scene.add(glow);
}
