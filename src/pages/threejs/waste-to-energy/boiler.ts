import * as T from "three";
import { Fabric, mesh, mount } from "../../../shared/threejs/effects/fabric.ts";
import { tau } from "../../../shared/threejs/effects/math.ts";
import { blue, braces, ceramic, dark, half, ink, ladder, plate, rail, safety, silver, steel } from "./platform.ts";
import { period } from "./process.ts";

function fire(furnace: T.Group): (phase: number) => void {
  const phase = { value: 0 };
  // 火焰沿炉排倾角分层，变化只依赖时间轴，暂停或回放时保持火舌形状。
  const mat = new T.ShaderMaterial({
    uniforms: { phase },
    vertexShader: `
      varying vec3 p;
      void main() {
        p = vec3(uv, position.z);
        vec3 v = position;
        v.y -= .92 * (uv.x - .5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.0);
      }`,
    fragmentShader: `
      uniform float phase;
      varying vec3 p;
      void main() {
        float x = p.x * 31. + p.z * 7.;
        float h = p.y;
        float t = phase * 22. - 11. * h;
        x += h * (sin(t+x*.51) + .4 * cos(t*2. + x));
        float wave = sin(x+t*.5) + .6 * cos(x*2.53-t) + .4 * sin(4.7*x + t*1.5);
        float edge = sin(p.x*3.14159);
        float heat = (.38 + .24*edge + .15*wave) * smoothstep(.0,.32,edge) - h;
        vec3 glow = mix(vec3(2.1,.08,.006),vec3(4.,2.7,.33),smoothstep(.04,.55,heat));
        gl_FragColor = vec4(glow, smoothstep(-.16,.13,heat) * smoothstep(0.,.09,h));
      }`,
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
  });
  for (let i = 0; i < 3; i++) {
    const geometry = new T.PlaneGeometry(3.95, 3.1).translate(0, 0, -1 + .86 * i);
    mesh(furnace, geometry, mat, -3.43, 3.16, 0, false);
  }
  const glow = new T.PointLight(0xff7217, 13, 5.4);
  glow.position.set(-3.3, 2.7, .32);
  furnace.add(glow);
  return (angle: number): void => {
    phase.value = angle;
    glow.intensity = 13 + 1.6 * Math.cos(angle * 34) + 1.1 * Math.sin(angle * 47);
  };
}

function buildFurnace(f: Fabric, furnace: T.Group): (phase: number) => void {
  const b = f.batch(furnace);
  b.box(-3.38, .53, -.29, 4.65, 1.04, 3.7, ink);
  b.box(-3.38, 2.59, -2.04, 4.65, 4.9, .26, 0x522c23);
  for (let y = 1.1; y < 5.1; y += .31) b.box(-3.38, y, -1.9, 4.44, .275, .12, 0x733824);
  for (const x of [-5.52, -1.32]) {
    b.box(x, 2.83, -.26, .32, 3.97, 3.58, 0xa95624);
    for (const z of [-2.13, 1.57]) b.box(x, 2.54, z, .27, 5, .25, steel);
    for (const y of [1.12, 1.87, 2.62, 3.37, 4.12, 4.87]) b.box(x, y, -.27, .47, .09, 3.68, silver);
  }
  b.box(-4.65, 4.83, -.31, 2.1, .31, 3.74, blue);
  b.box(-3.35, 4.84, 1.5, 4.57, .32, .24, ink);
  b.box(-3.35, 1.04, 1.57, 4.57, .15, .16, silver);
  for (let x = -5.4; x < -1.3; x += .38) b.box(x, .47, 1.63, .24, .69, .05, steel);
  b.beam([-5.37, 1.87, 1.36], [-1.49, .96, 1.36], .2, safety);
  const moving = mount(furnace);
  const bars = f.batch(moving, false);
  for (let i = 0; i < 18; i++) {
    const slat = i % 2 ? b : bars;
    slat.box(-5.26 + .216 * i, 2.09 - .051 * i, -.28, .203, .115, 3.25, i % 2 ? steel : dark);
  }
  bars.flush();
  b.flush();
  plate(furnace, f, "机械炉排", -3.42, .57, 1.7);
  const flames = fire(furnace);
  return (angle: number): void => {
    moving.position.set(.08 * Math.sin(8 * angle), .025 * Math.cos(8 * angle), 0);
    flames(angle);
  };
}

export function buildBoiler(f: Fabric, furnace: T.Group, boiler: T.Group): (time: number, closed: boolean) => void {
  const grate = buildFurnace(f, furnace);
  const b = f.batch(boiler);
  braces(b, .24, 1.57, 1.22, 8.33);
  braces(b, -.4, 1.57, -2.73, 8.33);
  b.box(-1.14, 6.55, -2.42, 4.94, 3.92, .37, steel);
  b.box(-1.13, 6.59, .22, 4.81, 3.44, .24, dark);
  for (const x of [-3.58, 1.28]) {
    b.box(x, 6.59, -.78, .24, 3.51, 3.64, ceramic);
    for (let i = 0; i < 10; i++) b.box(x, 6.54, -2.34 + i * .346, .32, 3.64, .045, steel);
  }
  // 水冷壁管束及上下集箱。
  for (let i = 0; i < 23; i++) {
    const x = -3.28 + i * .195;
    b.disc(x, 6.57, .77, .072, 3.13, i % 4 < 2 ? 0xcca278 : silver, 10);
    b.pipe([x, 8.13, .77], [x, 8.76, -.24], .072, silver);
  }
  for (const y of [5.01, 8.09]) b.disc(-1.14, y, .76, .133, 4.74, safety, 16, 0, 0, half);
  for (const y of [4.72, 8.38]) {
    b.box(-1.02, y, -.47, 5.65, .17, 4.64, steel);
    b.box(-1.02, y, 1.83, 5.67, .21, .09, blue);
    rail(b, -1.02, y + .1, 1.8, 5.53);
  }
  ladder(b, 1.35, 1.96, .12, 8.97);
  b.disc(-1.06, 8.92, -.35, .53, 4.02, silver, 32, 0, 0, half);
  for (const x of [-3.07, .95]) b.ball(x, 8.92, -.35, .31, .53, .53, ceramic, 24);
  for (const x of [-2.85, -2.06, -.04, .73]) b.disc(x, 8.92, -.35, .56, .09, blue, 32, 0, 0, half);
  for (const x of [-2.38, -1.92]) {
    b.disc(x, 9.56, -.35, .1, .42, steel);
    b.disc(x, 9.78, -.35, .19, .09, safety);
  }
  b.flush();
  const cover = mount(boiler);
  const panels = f.batch(cover, false);
  for (let i = 0; i < 7; i++) {
    panels.box(-3.13 + i * .66, 6.57, 1.02, .635, 3.46, .12, ceramic);
    panels.box(-5.1 + i * .56, 2.93, 1.58, .54, 3.44, .12, blue);
  }
  panels.flush();
  plate(boiler, f, "余热锅炉", -2.18, 8.44, 1.95);
  return (time: number, closed: boolean): void => {
    cover.visible = closed;
    grate(tau * time / period);
  };
}
