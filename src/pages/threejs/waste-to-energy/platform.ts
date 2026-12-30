import * as T from "three";
import { Fabric, mount, sign } from "../../../shared/threejs/effects/fabric.ts";

export type Batch = ReturnType<Fabric["batch"]>;
export const steel = 0x557289, silver = 0xa3b5bd, ink = 0x1d3548, blue = 0x127f9b;
export const safety = 0xf5a127, ceramic = 0xcad8d9, dark = 0x0c2232;
export const half = Math.PI / 2;

export function rail(b: Batch, x: number, y: number, z: number, width: number): void {
  const count = Math.ceil(width / .82);
  for (let i = 0; i <= count; i++) b.box(x + width * (i / count - .5), y + .255, z, .036, .51, .036, safety);
  for (const h of [.24, .5]) b.box(x, y + h, z, width + .035, .035, .035, safety);
}

export function ladder(b: Batch, x: number, z: number, bottom: number, top: number): void {
  for (const dx of [-.19, .19]) b.box(x + dx, (top + bottom) / 2, z, .045, top - bottom, .045, safety);
  for (let y = bottom; y <= top; y += .24) b.box(x, y, z, .38, .03, .03, silver);
}

export function braces(b: Batch, left: number, right: number, z: number, top: number, base: number = 0): void {
  const n = Math.ceil((top - base) / 1.75);
  for (const x of [left, right]) {
    b.box(x, (top + base) / 2, z, .16, top - base, .16, steel);
    b.box(x, base + .09, z, .37, .18, .37, ink);
  }
  for (let i = 0; i < n; i++) {
    const y = base + (top - base) * i / n;
    const next = base + (top - base) * (i + 1) / n;
    b.box((left + right) / 2, next, z, right - left, .11, .11, steel);
    b.beam([left, y, z], [right, next, z], .082, steel);
    b.beam([right, y, z], [left, next, z], .082, steel);
  }
}

export function deck(f: Fabric, root: T.Scene): void {
  const platform = mount(root);
  const b = f.batch(platform);
  b.round(0, -.55, 0, 29.9, .96, 12.6, .2, dark);
  b.round(0, -.25, 0, 30.05, .075, 12.72, .03, 0x2aabc1);
  b.round(0, -.1, 0, 30, .2, 12.68, .09, 0x304753);
  for (let i = -14; i <= 14; i++) {
    b.box(i, .008, 0, .016, .01, 12.4, ink);
    b.box(i, -.61, 6.31, .94, .47, .05, 0x213d51);
    for (let j = 0; j < 3; j++) b.box(i - .29 + .3 * j, -.61, 6.34, .14, .08, .05, steel);
  }
  for (let i = -6; i <= 6; i++) b.box(0, .01, i, 29.8, .012, .016, ink);
  for (const z of [-5.83, 5.83]) {
    b.box(0, .02, z, 28.8, .03, .05, silver);
    for (let j = -14; j <= 14; j++) b.box(j, .02, z * .94, .53, .025, .048, safety);
  }
  for (const x of [-14.6, 14.6]) b.box(x, .02, 0, .06, .03, 11.72, silver);
  // 前侧给水泵、储罐与双路管架。
  for (const x of [-12.8, -11.15]) {
    b.disc(x, 1, 4.26, .75, 1.95, blue, 32);
    b.ball(x, 1.97, 4.26, .747, .29, .747, silver, 24);
    for (const y of [.18, .68, 1.46, 1.94]) b.disc(x, y, 4.26, .78, .065, silver, 32);
    b.disc(x, 2.26, 4.26, .16, .14, steel);
    b.pipe([x, .55, 4.26], [x, .55, 5.24], .07, 0x1699ac);
  }
  for (let j = 0; j < 2; j++) {
    const z = 5.24 - j * .23;
    b.pipe([-12.83, .55, z], [-1.2, .55, z], .076, j ? silver : blue);
    for (let x = -12.2; x < -1.5; x += 1.7) b.disc(x, .55, z, .1, .071, ink, 12, 0, 0, half);
  }
  for (const x of [-9.3, -7.7]) {
    b.box(x, .17, 4.05, 1.28, .32, 1.38, steel);
    b.disc(x, .72, 4.02, .34, 1.05, blue, 24, half);
    b.disc(x, .72, 4.51, .36, .15, silver, 24, half);
    b.disc(x, .72, 4.65, .25, .14, dark, 24, half);
    for (let j = 0; j < 8; j++) b.disc(x, .72, 3.62 + j * .103, .37, .03, blue, 24, half);
  }
  for (let i = 0; i < 10; i++) b.box(-12.3 + i * 2.6, .22, -5.01, .15, .44, .91, steel);
  for (const z of [-5.3, -5.05, -4.8]) b.pipe([-13.3, .54, z], [13.35, .54, z], .095, silver);
  b.flush();
}

export function plate(parent: T.Object3D, f: Fabric, text: string, x: number, y: number, z: number): void {
  const b = f.batch(parent, false);
  const width = text.length * .28 + .54;
  b.box(x, y, z, width, .55, .065, dark);
  b.box(x - width / 2 + .055, y, z + .036, .1, .53, .02, safety);
  b.flush();
  sign(parent, text, width - .35, .315, [x + .05, y, z + .04], 0, "#eaf6ff", 0, true);
}
