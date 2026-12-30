import type { GeometryInstance } from "cesium";
import { Mesh } from "./mesh.ts";
import { deadline, routeY, sectionX, spanCount, spanLength } from "./schedule.ts";

// 使用沿线弧段的局部纵横轴放置梁板和轨枕，轨道与站台共享同一组里程点。
function frame(mesh: Mesh, x: number, length: number): (offset: number, z: number, d: number, h: number, color: number) => void {
  const a = routeY(x), b = routeY(x + length);
  const angle = Math.atan2(b - a, length);
  const width = Math.hypot(length, b - a) + .04;
  return (offset: number, z: number, d: number, h: number, color: number): void => {
    mesh.box(x + length / 2 - Math.sin(angle) * offset, (a + b) / 2 + Math.cos(angle) * offset, z, width, d, h, color, angle);
  };
}

function pier(mesh: Mesh, x: number): void {
  const y = routeY(x), angle = Math.atan2(routeY(x + 1) - y, 1);
  mesh.box(x + 1.8, y + 1, .34, 9, 13, .08, 0x203545, angle);
  mesh.box(x, y, 0, 7, 11, 1.8, 0xabc4cf, angle);
  for (const side of [-1, 1]) {
    const cx = x - Math.sin(angle) * side * 3.2, cy = y + Math.cos(angle) * side * 3.2;
    mesh.post(cx, cy, 1.8, 1.64, 14.2, 0xe0edf5, .88);
    mesh.post(cx, cy, 14, 1.48, 2.5, 0xcadfec, 1.44);
    mesh.post(cx, cy, 3, 1.68, 1.1, 0xffac39);
  }
  mesh.box(x, y, 16, 4.2, 12, 2, 0xe7f3fa, angle, 1.14);
}

function viaduct(mesh: Mesh, x: number, station: boolean): void {
  const make = frame(mesh, x, spanLength / 2);
  const end = frame(mesh, x + spanLength / 2, spanLength / 2);
  for (const segment of [make, end]) {
    segment(0, 18, 9, 2.1, 0xc2dee8);
    segment(0, 20, 14, 1, 0xf4ffff);
    segment(0, 21, 12.8, .25, 0x708fa4);
    for (const side of [-1, 1]) {
      segment(side * 6.7, 21, .5, 1.45, 0xf4ffff);
      segment(side * 7, 21.7, .26, .8, 0x20f1e0);
      if (!station) continue;
      segment(side * 9.5, 19, 6.4, 4, 0xd7eef4);
      segment(side * 7.3, 23, .6, .12, 0xffcf77);
      segment(side * 12, 23, .25, 4, 0x71b5ba);
    }
  }
}

function track(mesh: Mesh, x: number, station: boolean): void {
  for (let step = 0; step < 4; step++) {
    const start = x + step * 10;
    const segment = frame(mesh, start, 10);
    for (const side of [-1, 1]) {
      const track = side * 3.36;
      segment(track, 21.25, 4.7, .4, 0x293f57);
      for (let i = 0; i < 4; i++) frame(mesh, start + i * 2.5, .64)(track, 21.65, 3.95, .2, 0xa3b4bb);
      for (const rail of [-1, 1]) segment(track + rail * 1.12, 21.85, .34, .28, 0xf7fbff);
      if (!station) segment(track, 27.2, .14, .14, 0x9ac3db);
      if (step % 2 === 0) {
        const pole = frame(mesh, start, .55);
        pole(side * (station ? 11 : 6.2), 21.5, .55, station ? 10 : 7, 0xecf6ff);
        pole(side * 3.7, 27.2, 5.6, .4, 0xbbcdd9);
      }
    }
    if (station) {
      // 留出中央采光带，站房两侧分节铺装弧形雨棚。
      segment(0, 31, 24, .55, 0xb9cfdf);
      for (const side of [-1, 1]) {
        segment(side * 7.1, 31.45, 10.2, .75, 0xe1f3ff);
        segment(side * 12, 29.4, .65, 2.9, 0x26d0cb);
        frame(mesh, start, .95)(side * 7.2, 32, 10.4, .55, 0x5c7e94);
      }
      segment(0, 31.55, 4.2, .6, 0x56b9c8);
    }
  }
}

export function buildSection(_title: string, index: number): GeometryInstance {
  const mesh = new Mesh();
  const start = sectionX(index) - spanLength * spanCount / 2;
  for (let span = 0; span < spanCount; span++) {
    const x = start + span * spanLength;
    const station = (index === 1 || index === 4) && span > 0 && span < 3;
    mesh.box(x + 20, routeY(x + 20), .58, 40.2, .85, .1, 0x77bed0, Math.atan2(routeY(x + 40) - routeY(x), 40));
    mesh.schedule(deadline(index, span, 0));
    if (index === 0 && span === 0) pier(mesh, x);
    pier(mesh, x + spanLength);
    mesh.schedule(deadline(index, span, 1));
    viaduct(mesh, x, station);
    mesh.schedule(deadline(index, span, 2));
    track(mesh, x, station);
    mesh.schedule({ plan: 0, actual: 0 });
  }
  return mesh.instance(index + 1);
}
