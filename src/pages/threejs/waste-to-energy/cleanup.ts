import * as T from "three";
import { Fabric, mesh, mount } from "../../../shared/threejs/effects/fabric.ts";
import { tau } from "../../../shared/threejs/effects/math.ts";
import { blue, braces, ceramic, dark, half, ink, ladder, plate, rail, safety, silver, steel, type Batch } from "./platform.ts";
import { period } from "./process.ts";

const z = -2.95;

function ringWalk(b: Batch, x: number, y: number, r: number): void {
  b.disc(x, y, z, r, .1, steel, 32);
  for (const dy of [.27, .53]) b.hoop(x, y + dy, z, r, .018, safety, half);
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16;
    b.box(x + r * Math.cos(a), y + .26, z + r * Math.sin(a), .035, .54, .035, safety);
  }
}

function scrubberTower(f: Fabric, scrubber: T.Group): void {
  const x = 4.32;
  const b = f.batch(scrubber);
  for (const dz of [-.78, .78]) braces(b, x - .8, x + .8, z + dz, 2.4);
  b.custom(new T.CylinderGeometry(1.26, .31, 1.47, 32), x, 1.72, z, 1, 1, 1, silver);
  b.disc(x, 4.41, z, 1.26, 3.94, ceramic, 32);
  b.ball(x, 6.33, z, 1.26, .55, 1.26, silver, 32);
  b.disc(x, 4.95, z, 1.28, .78, blue, 32);
  for (let i = 0; i < 8; i++) b.disc(x, 2.45 + i * .54, z, 1.3, .05, steel, 32);
  for (const y of [2.43, 6.3]) ringWalk(b, x, y, 1.55);
  ladder(b, 5.12, -1.55, .15, 6.93);
  b.disc(3.17, 1.33, -.3, .75, 2.6, blue, 24);
  b.ball(3.17, 2.61, -.3, .75, .34, .75, ceramic, 24);
  for (const y of [.22, .96, 2.59]) b.disc(3.17, y, -.3, .79, .063, silver, 24);
  b.pipe([3.17, 2.72, -.3], [3.17, 5.78, -.3], .078, safety);
  b.pipe([3.17, 5.78, -.3], [4.32, 5.78, z], .078, safety);
  b.flush();
  plate(scrubber, f, "脱酸反应塔", 4.02, 4.93, -1.23);
}

function baghouse(f: Fabric, filter: T.Group): void {
  const b = f.batch(filter);
  braces(b, 6.78, 9.62, -4.05, 2.65);
  for (const x of [6.78, 8.2, 9.62]) b.box(x, 1.38, -1.82, .15, 2.76, .15, steel);
  const hopper = new T.CylinderGeometry(.91, .15, 1.37, 4);
  for (const x of [7.49, 8.91]) {
    for (const dz of [-.64, .64]) {
      b.custom(hopper, x, 2.05, z + dz, 1.05, 1, .95, silver, 0, Math.PI / 4);
      b.disc(x, 1.15, z + dz, .14, .49, steel);
    }
  }
  b.box(8.2, .71, z, 3.27, .46, 1.67, ink);
  b.box(8.2, 4, z - .51, 3, 2.37, 1.61, ink);
  for (const y of [2.81, 5.08]) b.box(8.2, y, z, 3.48, .31, 2.91, blue);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 12; i++) {
      const x = 6.92 + .23 * i, dz = z + .56 + j * .28;
      b.disc(x, 3.99, dz, .099, 2.11, ceramic, 10);
      b.disc(x, 4.82, dz, .115, .22, silver, 10);
    }
  }
  for (const x of [6.75, 7.45, 8.2, 8.95, 9.65]) b.box(x, 4, -1.57, .116, 2.28, .11, steel);
  rail(b, 8.2, 5.24, -1.57, 3.33);
  ladder(b, 9.72, -1.32, .2, 5.78);
  b.flush();
  plate(filter, f, "布袋除尘", 8.07, 5, -1.44);
}

function chimney(f: Fabric, stack: T.Group): (time: number) => void {
  const b = f.batch(stack);
  const x = 12.87;
  b.disc(x, .29, z, 1.14, .57, steel, 32);
  const shell = new T.CylinderGeometry(.49, .94, 11.1, 36, 1, true);
  b.custom(shell, x, 6.12, z, 1, 1, 1, new T.MeshStandardMaterial({ color: ceramic, side: T.DoubleSide }));
  const red = 0xc94c3d;
  for (const h of [8.99, 10.13, 11.27]) {
    const r = .5 + .45 * (11.67 - h) / 11.1;
    b.custom(new T.CylinderGeometry(r - .012, r + .012, .59, 36), x, h, z, 1, 1, 1, red);
  }
  for (const h of [4.41, 8.23, 10.67]) ringWalk(b, x, h, 1.03 - h * .021);
  b.hoop(x, 11.68, z, .5, .052, dark, half);
  b.disc(x, 11.62, z, .49, .08, dark, 32);
  ladder(b, x + .42, z + .86, .58, 8.73);
  // 引风机的叶轮和壳体分组，回放时角度直接由时间决定。
  b.box(10.82, .39, z, 1.86, .77, 1.38, steel);
  b.disc(10.82, 1.64, z, .89, 1.2, blue, 32, half);
  b.disc(10.82, 1.64, z + .6, .75, .06, dark, 32, half);
  b.hoop(10.82, 1.64, z + .75, .75, .071, steel);
  b.flush();
  const rotor = mount(stack, 10.82, 1.64, z + .73);
  const blades = f.batch(rotor, false);
  blades.disc(0, 0, 0, .2, .27, safety, 24, half);
  for (let i = 0; i < 9; i++) {
    const a = i * tau / 9;
    blades.box(.4 * Math.cos(a), .4 * Math.sin(a), 0, .54, .148, .09, silver, 0, 0, a + .37);
  }
  blades.flush();
  // 用一层随风弯折的开放曲面表示凝结水雾，沿轮廓和扩散方向逐渐隐去。
  const phase = { value: 0 };
  const mist = new T.ShaderMaterial({
    uniforms: { phase }, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 st;
      varying float facing;
      uniform float phase;
      void main() {
        st = uv;
        vec3 p = position;
        p.xz *= 1. + .16 * sin(uv.y * 19. - phase);
        p.x += 1.62 * uv.y * uv.y;
        vec4 view = modelViewMatrix * vec4(p, 1.);
        facing = max(dot(normalize(normalMatrix * normal), normalize(-view.xyz)), 0.);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float facing;
      uniform float phase;
      void main() {
        float plume = .7 + .22 * sin(st.y * 17. - phase + sin(st.x * 18.85));
        float fade = 1. - smoothstep(.05, 1., st.y);
        gl_FragColor = vec4(.76, .89, .97, .21 * facing * facing * fade * plume);
      }`,
  });
  mesh(stack, new T.CylinderGeometry(.92, .38, 3.34, 24, 30, true), mist, x, 13.32, z, false);
  return (time: number): void => {
    rotor.rotation.z = -time * tau * 16 / period;
    phase.value = time * tau * 17 / period;
  };
}

export function buildCleanup(f: Fabric, scrubber: T.Group, filter: T.Group, stack: T.Group): (time: number) => void {
  scrubberTower(f, scrubber);
  baghouse(f, filter);
  return chimney(f, stack);
}
