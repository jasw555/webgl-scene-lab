import * as T from "three";
import { Fabric, lit, mount } from "../../../shared/threejs/effects/fabric.ts";
import { tau } from "../../../shared/threejs/effects/math.ts";
import { blue, ceramic, dark, half, ink, plate, safety, silver, steel } from "./platform.ts";
import { period } from "./process.ts";

const y = 2.05, z = 3.45;

function generatorHall(f: Fabric, generator: T.Group): void {
  const b = f.batch(generator);
  b.round(7.73, .64, z, 3.6, 1.23, 2.6, .14, steel);
  b.disc(7.64, y, z, .89, 2.8, blue, 32, 0, 0, half);
  for (let i = 0; i < 18; i++) {
    const a = i * tau / 18;
    b.box(7.68, y + .91 * Math.cos(a), z + .91 * Math.sin(a), 2.26, .11, .078, 0x3ba2ac, a);
  }
  for (const x of [6.26, 8.97]) {
    b.disc(x, y, z, .98, .22, silver, 32, 0, 0, half);
    b.disc(x, y, z, .72, .38, ink, 32, 0, 0, half);
  }
  b.round(7.53, 3.12, z, 1.87, .46, 1.07, .09, ceramic);
  for (const x of [6.56, 7.61, 8.66]) b.box(x, .66, z + 1.32, .83, .91, .08, ink);
  b.round(11.86, 1.06, z, 2.8, 2.1, 2.06, .09, silver);
  b.box(11.86, 2.13, z, 3, .16, 2.35, steel);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 21; i++) b.box(10.67 + i * .119, 1.13, z + s * 1.19, .065, 1.72, .49, steel);
  }
  const power = lit(0xffae38, 1.6);
  for (let j = 0; j < 3; j++) {
    const dz = z - .64 + j * .64;
    for (const x of [11.21, 12.56]) {
      b.disc(x, 2.64, dz, .086, .94, dark);
      for (let i = 0; i < 6; i++) b.disc(x, 2.42 + i * .098, dz, .143, .059, 0x414455);
      b.disc(x, 3.09, dz, .12, .11, safety);
    }
    b.pipe([9.63, 1.24, dz], [9.63, 3.15, dz], .047, power);
    b.pipe([9.63, 3.15, dz], [11.21, 3.15, dz], .047, power);
    b.pipe([9.63, 1.24, dz], [8.52, 1.24, dz], .047, power);
  }
  b.flush();
  plate(generator, f, "发电机", 7.65, .65, 4.86);
  plate(generator, f, "升压变压器", 11.86, 1.18, 4.95);
}

export function buildTurbine(f: Fabric, turbine: T.Group, generator: T.Group): (time: number) => void {
  generatorHall(f, generator);
  const b = f.batch(turbine);
  b.round(3.86, .5, z, 4.02, .97, 2.65, .09, ink);
  for (const x of [2.11, 5.61]) {
    b.box(x, 1.37, z, .39, 1.51, 1.12, steel);
    b.disc(x, y, z, .51, .42, blue, 24, 0, 0, half);
    b.disc(x, y, z, .39, .51, silver, 24, 0, 0, half);
  }
  // 机壳沿轴向剖开，前半部露出渐扩叶列与联轴器。
  b.custom(new T.CylinderGeometry(.72, 1.08, 3, 28, 1, true, half, Math.PI), 3.86, y, z,
    1, 1, 1, new T.MeshStandardMaterial({ color: blue, side: T.DoubleSide }), 0, 0, half);
  b.disc(2.51, 2.76, z, .28, .55, steel, 24);
  b.disc(2.51, 3, z, .35, .11, silver, 24);
  for (let i = 0; i < 6; i++) b.box(2.5 + i * .55, .48, 4.8, .43, .6, .06, steel);
  for (const x of [2.46, 5.26]) b.hoop(x, y, z, x < 3 ? .72 : 1.04, .057, safety, 0, half);
  b.flush();
  plate(turbine, f, "汽轮机", 3.84, .65, 4.89);
  const rotor = mount(turbine, 0, y, z);
  const wheel = f.batch(rotor, false);
  wheel.disc(4.19, 0, 0, .18, 4.21, silver, 24, 0, 0, half);
  wheel.disc(5.99, 0, 0, .31, .3, safety, 24, 0, 0, half);
  for (let i = 0; i < 9; i++) {
    const x = 2.65 + i * .302;
    const length = .32 + i * .039;
    wheel.disc(x, 0, 0, .31, .156, 0xba742c, 24, 0, 0, half);
    for (let n = 0; n < 22; n++) {
      const a = n * tau / 22 + i * .07, r = .29 + length / 2;
      wheel.box(x, r * Math.cos(a), r * Math.sin(a), .128, length, .042, i % 2 ? silver : ceramic, a, 0, -.11);
    }
  }
  wheel.flush();
  return (time: number): void => { rotor.rotation.x = time * tau * 23 / period; };
}
