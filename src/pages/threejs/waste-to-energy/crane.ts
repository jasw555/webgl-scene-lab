import * as T from "three";
import { Fabric, mount } from "../../../shared/threejs/effects/fabric.ts";
import { seed, tau } from "../../../shared/threejs/effects/math.ts";
import { braces, ceramic, dark, half, ink, ladder, plate, rail, safety, silver, steel } from "./platform.ts";
import { grabPose, hopperX } from "./process.ts";

export function buildCrane(f: Fabric, pit: T.Group): (time: number) => void {
  const b = f.batch(pit);
  const random = seed(525);
  const refuse = [0x7e8581, 0x938675, 0x657589, 0x9b6449, 0x877c62, 0x394957, 0xbbb5a3];
  b.box(-11.33, .65, -.25, 5.9, 1.3, 5.4, steel);
  b.box(-11.33, 2, -2.95, 5.9, 4, .16, silver);
  for (const x of [-14.16, -8.52]) b.box(x, 1.1, -.23, .26, 2.2, 5.45, silver);
  for (let i = 0; i < 14; i++) {
    b.box(-14.12 + i * .43, .65, 2.52, .08, 1.3, .13, silver);
    b.box(-14.12 + i * .43, 2.64, -2.83, .09, 2.72, .08, steel);
  }
  for (let i = 0; i < 380; i++) {
    const x = (random() - .5) * 4.94, z = (random() - .5) * 4.62;
    const y = 1.22 + .45 * Math.exp(-.4 * (x * x + z * z)) + random() * .29;
    b.box(-11.33 + x, y, -.25 + z, .18 + random() * .42, .2 + random() * .23, .32,
      refuse[i % refuse.length], random(), random() * tau, random());
  }
  for (const z of [-2.85, 2.29]) {
    b.box(-9.89, 7.94, z, 8.65, .33, .25, steel);
    b.box(-9.89, 8.12, z, 8.65, .1, .15, silver);
    for (const x of [-14, -8.34, -5.78]) {
      b.box(x, 3.98, z, .25, 7.96, .25, ink);
      b.beam([x, 6.5, z], [x + (x < -10 ? 1.2 : -1.2), 7.92, z], .15, steel);
    }
  }
  braces(b, -14, -11, -2.82, 7.84, 4);
  braces(b, -11, -8.34, -2.82, 7.84, 4);
  ladder(b, -13.96, 2.53, .15, 8.5);
  rail(b, -10, 8.1, 2.38, 8.1);
  b.box(hopperX, 2.01, -.28, 1.28, 3.9, 1.46, ink);
  b.beam([hopperX, 2.3, -.28], [-5.14, 1.95, -.28], 1.2, silver, 1.25);
  b.custom(new T.CylinderGeometry(1.7, .91, 1.4, 4, 1, true), hopperX, 4.12, -.28,
    1, 1, 1, new T.MeshStandardMaterial({ color: silver, side: T.DoubleSide }), 0, Math.PI / 4);
  b.box(hopperX, 3.55, -.28, 1.45, .16, 1.45, dark);
  for (const s of [-1, 1]) {
    b.box(hopperX, 4.82, -.28 + s * 1.2, 2.48, .1, .1, safety);
    b.box(hopperX + 1.2 * s, 4.82, -.28, .1, .1, 2.48, safety);
  }
  b.flush();
  plate(pit, f, "垃圾贮坑", -11.4, .75, 2.61);
  const carriage = mount(pit, 0, 8.32, -.28);
  const top = f.batch(carriage, false);
  for (const x of [-.51, .51]) {
    top.box(x, 0, 0, .24, .45, 5.6, safety);
    for (const z of [-2.57, 2.57]) top.disc(x, -.06, z, .16, .26, dark, 16, half);
  }
  top.box(0, .08, 0, 1.62, .25, 1.41, safety);
  top.disc(0, .46, -.08, .29, 1.04, steel, 24, 0, 0, half);
  top.box(0, .47, .49, 1.06, .4, .42, ceramic);
  top.flush();
  const cables = mount(carriage);
  const lines = f.batch(cables, false);
  for (const x of [-.17, .17]) for (const z of [-.17, .17]) lines.disc(x, -.5, z, .026, 1, ink, 6);
  lines.flush();
  const hook = mount(pit);
  const hub = f.batch(hook, false);
  hub.disc(0, -.16, 0, .31, .44, safety);
  hub.disc(0, -.34, 0, .4, .12, dark);
  hub.flush();
  const teeth = Array.from({ length: 5 }, (_: unknown, i: number): T.Group => {
    const axis = mount(hook, 0, -.3, 0);
    axis.rotation.y = i * tau / 5;
    const tooth = mount(axis);
    const jaw = f.batch(tooth, false);
    jaw.beam([.15, 0, 0], [.64, -.53, 0], .15, safety, .19);
    jaw.beam([.64, -.53, 0], [.45, -1.02, 0], .14, safety, .31);
    jaw.beam([.45, -1.02, 0], [.11, -1.22, 0], .11, steel, .23);
    jaw.disc(.64, -.53, 0, .11, .34, dark, 12, half);
    jaw.flush();
    return tooth;
  });
  const payload = mount(pit);
  const pieces = f.batch(payload, false);
  for (let i = 0; i < 38; i++) pieces.box((random() - .5) * .61, (random() - .5) * .63,
    (random() - .5) * .68, .22, .27, .21, refuse[i % refuse.length], random(), random(), random());
  pieces.flush();
  return (time: number): void => {
    const p = grabPose(time);
    carriage.position.x = p.x;
    hook.position.set(p.x, p.y, -.28);
    cables.scale.y = carriage.position.y - p.y;
    for (const tooth of teeth) tooth.rotation.z = p.spread * .76;
    payload.visible = p.filled;
    payload.position.set(p.x, p.loadY, -.28);
  };
}
