// 翼型、机组与升压站比例改编自 MIT 授权示例，见 public/licenses/offshore-wind.txt。
import type { Geometry } from "cesium";
import { Mesh, type Point } from "./mesh.ts";

const white = 0xf5f8f8;
const steel = 0x96abb5;
const amber = 0xffb221;
const dark = 0x33485c;

export function createRotor(): Geometry {
  const mesh = new Mesh();
  mesh.rotor = true;
  mesh.sweep(12, 28, (t: number, a: number): Point => {
    const r = 1.77 * Math.sqrt(1 - t * t);
    return [r * Math.cos(a), 1.41 - t * 3.12, r * Math.sin(a)];
  }, (t: number): number => t < .2 ? 0x5ab4ca : white);
  for (let k = 0; k < 3; k++) {
    const angle = k * Math.PI * 2 / 3;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    mesh.sweep(48, 16, (t: number, u: number): Point => {
      const twist = (21 * (1 - t) ** 2 - .96) * Math.PI / 180;
      const width = .057 + Math.sqrt(1 - t) * (.83 + 7.81 * t ** .56 * (1 - t) ** 1.94 + 1.04 * (1 - t) ** 3);
      const x = (.5 + .023 * Math.sin(u)) * width * Math.cos(u);
      const d = -Math.sin(u) * width * (.122 + .84 * (1 - t) ** 9) * (.44 + .165 * Math.cos(u));
      const offset = .65 * Math.sin(4.37 * t) - 1.12 * t ** 4 + x * Math.cos(twist) - d * Math.sin(twist);
      const r = 1.38 + 40.42 * t;
      const depth = .46 + d * Math.cos(twist) + x * Math.sin(twist) + 1.33 * t ** 3;
      return [c * offset + s * r, -depth, c * r - s * offset];
    }, (t: number): number => t > .91 || Math.round(t * 48) === 41 ? 0xdc2016 : t < .04 ? steel : white);
  }
  return mesh.build();
}

export function createTower(): Geometry {
  const m = new Mesh();
  m.post(0, 0, -28, 6.5, 2.57, amber, 2.57, 32);
  m.post(0, 0, 6.3, 7, 3.49, steel, 3.49, 32);
  m.post(0, 0, 6.99, 55.5, 2.25, white, 1.24, 36);
  for (const z of [10, 24, 39, 51]) {
    const radius = 2.29 - (z - 7) * .0208;
    m.post(0, 0, z, z + .09, radius, steel, radius, 36);
  }
  for (const z of [7.55, 8.13]) m.post(0, 0, z, z + .095, 3.35, amber, 3.35, 32);
  for (let i = 0; i < 20; i++) {
    const a = Math.PI * i / 10;
    m.post(3.34 * Math.cos(a), 3.34 * Math.sin(a), 7, 8.18, .062, amber, .062, 5);
  }
  for (const sign of [-1, 1]) {
    m.post(.63 * sign, -2.66, -1, 8.55, .12, steel);
    m.post(1.32 * sign, -2.33, -1, 5.8, .24, dark);
  }
  for (let i = 0; i < 14; i++) m.box(0, -2.66, .39 + i * .528, 1.26, .21, .114, dark);
  // 超椭圆截面保持机舱大平面，在两端逐渐收圆。
  const rounded = (v: number): number => Math.sign(v) * Math.abs(v) ** .34;
  m.sweep(24, 40, (t: number, a: number): Point => {
    const r = Math.sqrt(1 - Math.max(0, Math.abs(t - .5) * 12 - 5) ** 2);
    const y = 2.47 + 4.26 * Math.sin(Math.PI * (t - .5));
    return [2.02 * r * rounded(Math.cos(a)), y, 55.93 - 1.9 * r * rounded(Math.sin(a))];
  }, (): number => white);
  m.box(0, 2.28, 54.67, 3.92, 7.88, .85, 0xdadfdc);
  m.box(0, 2.11, 56.5, 4.08, 2.81, .41, 0x228fad);
  m.sweep(3, 32, (t: number, a: number): Point =>
    [1.56 * Math.cos(a), -2.53 + t * 1.18, 55.98 - 1.56 * Math.sin(a)],
  (t: number): number => t < .35 ? steel : dark);
  m.box(0, 1.84, 55.53, 4.07, 1.12, .12, steel);
  m.box(0, 1.84, 55.29, 4.05, 1.12, .09, steel);
  for (let i = 0; i < 6; i++) m.box(0, 5.12, 55.54 + i * .29, 4.13, 1.96, .17, dark);
  m.post(0, 4.1, 57.68, 59.6, .11, dark);
  m.box(0, 4.1, 59.5, 1.98, .39, .18, white);
  m.box(0, 1.27, 57.91, 2.24, 2.22, .53, white);
  return m.build();
}

export function createStation(): Geometry {
  const m = new Mesh();
  for (const y of [-11, 11]) {
    for (const sign of [-1, 1]) {
      m.post(sign * 15, y, -28, 15, 1.64, amber, 1.64, 20);
      m.box(0, y, 7, 30, .73, .91, amber, sign * .39);
      m.box(0, y, -13, 30, .85, .95, amber, sign * .75);
    }
  }
  for (const z of [14, 21, 29]) {
    m.box(0, 0, z, 44, 32, 1.2, dark);
    m.box(0, 0, z + .66, 44.2, 32.2, .34, amber);
    m.box(0, 0, z + .86, 43.5, 31.5, .12, 0x557581);
    for (const side of [-1, 1]) {
      m.box(0, 15.8 * side, z + 2.1, 44, .14, .14, amber);
      for (let i = -21; i <= 21; i += 3) m.box(i, 15.8 * side, z + 1.42, .12, .12, 1.4, amber);
    }
    if (z === 29) continue;
    m.box(0, 0, z + 4, 39, 27.5, 6.8, white);
    for (const sign of [-1, 1]) {
      for (let i = -16; i <= 16; i += 4) {
        m.box(i, sign * 13.8, z + 4.1, 3.6, .23, 2.4, dark);
        m.box(i, sign * 14, z + 4.2, 3.12, .08, 1.4, i % 3 ? 0x296887 : 0xffcd65);
      }
      for (let i = 0; i < 10; i++) m.box(sign * 19.55, 0, z + i * .4 + 1.7, .2, 22, .27, dark);
    }
  }
  for (const x of [-12, -4, 4]) {
    m.box(x, 4, 32.8, 6.5, 12, 6, steel);
    m.box(x, -2.05, 32.8, 5.8, .17, 4.85, dark);
    for (let k = 0; k < 12; k++) m.box(x, -2.17, 30.68 + k * .39, 5.72, .18, .19, steel);
    for (let j = 0; j < 9; j++) m.box(x, j + .2, 35.94, 5.85, .61, .28, dark);
  }
  for (const x of [-21.8, 21.8]) {
    for (const z of [14, 21, 29]) {
      m.box(x, 0, z + 2.1, .14, 32, .14, amber);
      for (let i = -15; i <= 15; i += 3) m.box(x, i, z + 1.42, .12, .12, 1.4, amber);
    }
  }
  m.post(16, -10, 29, 39, 1.1, amber);
  m.box(16, -10, 37, 3, 2.9, 3.3, amber);
  m.box(16, -10, 37.6, 3.14, 3, 1.25, dark);
  m.box(10, -10, 41, 20, 1.15, 1.42, amber, -.33);
  m.post(1, -10, 36, 44, .1, dark);
  m.post(-18, 12, 29, 49, .32, white);
  for (const z of [42, 45, 48]) m.box(-18, 12, z, 4, .35, .26, white);
  return m.build();
}
