/* SPDX-License-Identifier: MIT */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Fabric, mesh } from "../../../shared/threejs/effects/fabric.ts";
import { tau } from "../../../shared/threejs/effects/math.ts";
import { shape } from "./shape.ts";

const { cos, sin } = Math;
type Batch = ReturnType<Fabric["batch"]>;
export type Profile = [number, number][];
export interface Heat {
  power: T.IUniform<number>;
  z: T.IUniform<number>;
  clock: T.IUniform<number>;
}

// 条形灯反射、车削纹理和热辐射。燃烧室位置使用世界坐标，拆解时随模块移动。
export function finish(hex: number, heat: Heat, gloss = .74, grain = .04): T.ShaderMaterial {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { albedo: { value: new T.Color(hex) }, gloss: { value: gloss }, grain: { value: grain },
      fire: heat.power, originZ: heat.z, partHighlight: { value: 0 } },
    vertexShader: `
 varying vec3 n,p,local;
 void main(){
   local=position;vec4 pt=vec4(position,1.);vec3 N=normal;
   #ifdef USE_INSTANCING
    pt=instanceMatrix*pt;
    mat3 im=mat3(instanceMatrix);
    N=im*(N/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
   #endif
   p=(modelMatrix*pt).xyz;
   n=normalize(normalMatrix*N);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 n,p,local;
 uniform vec3 albedo;
 uniform float gloss,grain,fire,originZ,partHighlight;
 float panel(float k,float w){ return exp(-k*k/(w*w)); }
 void main(){
   vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
   vec3 eye=normalize((viewMatrix*vec4(p,1.)).xyz);
   vec3 q=reflect(eye,N);
   float rim=1.-clamp(dot(-eye,N),0.,1.);
   float line=sin(local.z*1500.+2.*sin(local.y*5.));
   float brush=grain*line*(1.-smoothstep(.4,2.,fwidth(local.z)*750.));
   float v=q.y+.18*q.x+brush;
   float f=1.-gloss;
   vec3 ref=vec3(.12,.16,.22)*(.53+.48*v);
   ref+=vec3(.63,.8,1.06)*panel(v-.62,.088+.46*f);
   ref+=vec3(2.9,3.1,3.45)*panel(v-.735,.01+.079*f);
   ref+=vec3(.34,.62,.95)*panel(v+.5,.088+.22*f);
   ref+=vec3(1.13,1.27,1.4)*panel(v+.61,.009+.05*f);
   ref+=vec3(.89,.71,.52)*panel(q.x+.825,.023+.34*f)*smoothstep(-.5,.6,q.y);
   ref+=vec3(1.3,1.75,2.)*panel(q.x-.88,.027+.26*f);
   float diff=.174+.49*max(0.,dot(normalize(vec3(-.6,.8,.52)),N))+.21*max(0.,N.y);
   vec3 tint=albedo*(diff+brush);
   vec3 c=mix(tint,tint*.25+ref*(albedo+.029),gloss)+ref*rim*rim*.19;
   float d=length(vec2(p.z-originZ,length(p.xy)-.813));
   float occlusion=smoothstep(.1,1.5,length(p.xy));
   c*=.64+.36*occlusion;
   c+=vec3(1.6,.36,.047)*fire*(.25+gloss)*exp(-d*3.05)*(.35+.65*abs(q.x));
   c=mix(c, c*vec3(.53,1.26,1.42)+vec3(.021,.23,.36)*(.42+rim*rim*2.),partHighlight);
   gl_FragColor=vec4(c,1.);
 }`,
  });
}

// 回转截面保留台阶的硬边，沿轴向修正法线。
export const polar = (r: number, a: number, z: number): T.Vector3Tuple => [r * cos(a), r * sin(a), z];
export function turned(profile: Profile, a = 0, b = tau, steps = 88): T.BufferGeometry {
  const p = profile;
  const g = shape(steps, p.length - 1, (u: number, _v: number, _i: number, j: number): T.Vector3Tuple => polar(p[j][1], a + (b - a) * u, p[j][0]));
  const normal = g.attributes.normal;
  for (let j = 0; j < p.length; j++) {
    const l = p[Math.max(0, j - 1)],
      r = p[Math.min(p.length - 1, j + 1)];
    const dz = r[0] - l[0],
      dr = r[1] - l[1],
      d = Math.hypot(dz, dr) || 1;
    for (let i = 0; i <= steps; i++) {
      const t = a + ((b - a) * i) / steps;
      normal.setXYZ(j * (steps + 1) + i, (cos(t) * dz) / d, (sin(t) * dz) / d, -dr / d);
    }
  }
  return g;
}
export const ring = (front: number, back: number, inner: number, outer: number, bevel = 0.01): Profile => [
  [front, inner],
  [front, outer - bevel],
  [front - bevel, outer],
  [back + bevel, outer],
  [back, outer - bevel],
  [back, inner],
  [front, inner],
];
export function lathe(root: T.Object3D, mat: T.Material, profile: Profile, start?: number, end?: number, steps?: number): void {
  mesh(root, turned(profile, start, end, steps), mat);
}

export function pack(root: T.Object3D, mat: T.Material, geoms: T.BufferGeometry[]): void {
  if (!geoms.length) return;
  const joined = mergeGeometries(geoms);
  geoms.forEach((geometry: T.BufferGeometry): void => geometry.dispose());
  mesh(root, joined, mat);
}

export function fasteners(batch: Batch, mat: T.Material, z: number, r: number, n: number, length = .042, size = .022, a = 0, b = tau): void {
  for (let i = 0; i < n; i++) {
    const t = a + ((b - a) * (i + 0.5)) / n;
    batch.pipe(polar(r, t, z), polar(r, t, z + length), size, mat, 6);
  }
}

// 沿半径逐步改变弦长与扭角，使风扇叶片呈后掠形。
export function blade(fan = false, stator = false): T.BufferGeometry {
  const chord = fan ? 32 : 10;
  return shape(chord, fan ? 27 : 5, (u: number, v: number): T.Vector3Tuple => {
    const x = 0.5 - 0.5 * cos(u * tau),
      z = 0.5 - x;
    const scale = fan ? 0.48 + 0.66 * v ** 0.78 : 0.79 + 0.19 * v;
    const a = fan ? 0.88 - v * 0.49 : stator ? -0.77 : 0.68;
    const camber =
      (stator ? -1 : 1) * (0.137 * sin(Math.PI * x) + sin(tau * u) * (0.025 - 0.017 * x));
    const y = scale * (z * cos(a) - camber * sin(a)) + (fan ? v * (v - 0.53) * 0.52 : 0.082 * v);
    const axial =
      scale * (z * sin(a) + camber * cos(a)) + (fan ? 0.18 * sin(3.9 * v) - 0.08 * v * v : 0);
    return [v, y, axial];
  });
}
export function vanes(batch: Batch, g: T.BufferGeometry, mat: T.Material, z: number, inner: number,
  outer: number, count: number, chord: number, offset = 0): void {
  for (let i = 0; i < count; i++) {
    const a = (tau * (i + offset)) / count;
    batch.custom(g, ...polar(inner, a, z), outer - inner, chord, chord, mat, 0, 0, a);
  }
}
