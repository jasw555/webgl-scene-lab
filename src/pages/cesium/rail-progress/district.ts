import type { GeometryInstance } from "cesium";
import { Mesh } from "./mesh.ts";
import { routeY } from "./schedule.ts";

function tower(mesh: Mesh, x: number, y: number, floors: number): void {
  const h = floors * 4;
  mesh.box(x + 3, y - 2, .19, 39, 30, .04, 0x1f3549);
  mesh.box(x, y, .22, 34, 26, h, 0x50728c);
  mesh.box(x, y, h + .22, 35, 27, .8, 0x7993ab);
  mesh.box(x - 6, y + 4, h + 1, 11, 9, 2.5, 0x4f7087);
  for (let i = 0; i < floors; i++) {
    mesh.box(x, y, 1.3 + 4 * i, 34.2, 26.2, 2.25, 0x34546c);
    if (i % 3 === 1) mesh.box(x - 5, y - 13.2, 1.5 + i * 4, 8, .3, 1.7, 0xffcc80);
  }
}

function avenue(mesh: Mesh, y: number): void {
  mesh.box(0, y, .16, 1720, 26, .09, 0x658297);
  mesh.box(0, y, .25, 1720, 20, .04, 0x243445);
  mesh.box(0, y, .29, 1720, .6, .07, 0xd5ab61);
  for (let i = -34; i <= 34; i++) {
    const x = i * 17;
    for (const side of [-1, 1]) {
      mesh.box(x, y + side * 5, .3, 8, .28, .03, 0x97a8b8);
      if (Math.abs(x) < 77) continue;
      mesh.post(x, y + side * 16, .12, .42, 3.8, 0x253443);
      mesh.post(x, y + side * 16, 2, 3.1 + (i % 3) * .38, 6, i % 2 ? 0x307570 : 0x418882, .26);
    }
    if (i % 4 === 0) {
      const lane = y + (i % 8 === 0 ? 7 : -3);
      mesh.box(x, lane, .36, 5, 2.5, 1.1, i % 3 ? 0xd8e4ea : 0xff9459);
      mesh.box(x, lane, 1.46, 3, 2.4, .76, 0x4f627b, 0, .68);
    }
  }
}

function crane(mesh: Mesh, x: number, y: number): void {
  const yellow = 0xffac31;
  mesh.box(x, y, .3, 7, 7, 2.2, 0x8996a2);
  for (const dx of [-1.5, 1.5]) for (const dy of [-1.5, 1.5]) mesh.box(x + dx, y + dy, 2, .52, .52, 48, yellow);
  for (let i = 0; i <= 12; i++) mesh.box(x, y, 3 + i * 3.8, 3.6, 3.6, .58, yellow);
  mesh.box(x, y, 47, 5.5, 4.5, 2.6, 0xffdb83);
  mesh.box(x, y - 10, 44, 3.8, 53, 1.4, yellow);
  mesh.box(x, y + 13, 42, 4.5, 5, 3, 0xa7b4b6);
  mesh.box(x, y - 21, 24, .21, .24, 20, 0xffe5b7);
  mesh.box(x, y - 21, 23, 1.4, 1.4, 1.9, yellow);
}

export function district(): GeometryInstance {
  const mesh = new Mesh();
  mesh.box(0, 0, -20, 4000, 4000, 20, 0x2b4454);
  mesh.box(0, 0, 0, 136, 3900, .22, 0x167391);
  for (let i = 0; i < 120; i++) {
    mesh.box(57 * Math.cos(5 * i), Math.sin(i * 3.3) * 440, .23, 1.3, 4 + i % 13, .04, 0x338ca7);
  }
  for (const sign of [-1, 1]) {
    mesh.box(69 * sign, 0, 0, 3, 3900, 1.1, 0x8ca4a9);
    mesh.box(81 * sign, 0, 0, 20, 3900, .19, 0x3e6865);
    for (let i = 0; i < 7; i++) {
      const x = sign * (150 + 128 * i);
      mesh.box(x + 66, 0, 0, 15, 2200, .1, 0x263748);
      mesh.box(x + 66, 0, .11, .44, 2200, .01, 0x977d52);
      for (let j = -4; j <= 4; j++) {
        if (j === 0) continue;
        const y = Math.sign(j) * (132 + (Math.abs(j) - 1) * 112);
        mesh.box(x, y, .1, 104, 80, .08, 0x435e71);
        for (const side of [-1, 1]) {
          const floors = j < 0 ? 2 + i % 3 : 4 + ((i + j) * (i + 7) + side * 5) % 16;
          tower(mesh, x + side * 23, y, floors);
        }
      }
    }
    for (const y of [68, 185, 297, 409]) avenue(mesh, y * sign);
  }
  for (const x of [-201, 125, 302]) {
    const y = routeY(x);
    crane(mesh, x, y + 26);
    for (let i = 0; i < 4; i++) {
      mesh.box(x + 10 + 4 * i, y - 22, .18, 3.7, 9, 3.6, i % 2 ? 0xf09534 : 0x8aa7ad);
    }
  }
  return mesh.instance(0);
}
