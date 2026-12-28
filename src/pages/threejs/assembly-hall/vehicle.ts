/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasMap, type Fabric, lit, mesh, metal } from '../../../shared/threejs/effects/fabric.ts';

type Batch = ReturnType<Fabric['batch']>;
type Point = [number, number, number];
type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

const half = Math.PI / 2;
const tau = Math.PI * 2;
const sides = [-1, 1];
const black = 0x12171c;
const graphite = 0x262d33;
const alloy = 0xc4ccd1;
const leather = 0xad542f;
const saddle = 0x74381f;
const seam = 0xe8ad75;

/** 同一表面处理的异形件合成一份带顶点色的几何，重复件在外层实例化。 */
class Solids {
  private readonly shapes: T.BufferGeometry[] = [];

  add(shape: T.BufferGeometry, color: number, x: number, y: number, z: number,
    rx: number = 0, ry: number = 0, rz: number = 0): void {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.deleteAttribute('uv');
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')));
    g.translate(x, y, z);
    const tint = new T.Color(color);
    const colors = new T.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b);
    g.setAttribute('color', colors);
    this.shapes.push(g);
  }

  pad(x: number, y: number, z: number, w: number, h: number, d: number, r: number,
    color: number, rz: number = 0, rx: number = 0, ry: number = 0): void {
    this.add(new RoundedBoxGeometry(w, h, d, 1, r), color, x, y, z, rx, ry, rz);
  }

  tube(path: Point[], r: number, color: number, steps: number = 12): void {
    const points = path.map((p: Point): T.Vector3 => new T.Vector3(...p));
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), steps, r, 6), color, 0, 0, 0);
  }

  profile(outline: [number, number][], color: number, segments: number = 48): void {
    const points = outline.map(([r, z]: [number, number]): T.Vector2 => new T.Vector2(r, z));
    this.add(new T.LatheGeometry(points, segments), color, 0, 0, 0, half);
  }

  finish(): T.BufferGeometry {
    return mergeGeometries(this.shapes);
  }
}

function castParts(fabric: Fabric, parent: T.Group, id: string, build: (s: Solids) => void,
  metallic: number, roughness: number, placements: T.Matrix4[]): void {
  const geo = fabric.stockShape('assembly/' + id, (): T.BufferGeometry => {
    const s = new Solids();
    build(s);
    return s.finish();
  });
  const parts = new T.InstancedMesh(geo, metal(0xffffff, metallic, roughness, { vertexColors: true }), placements.length);
  placements.forEach((matrix: T.Matrix4, i: number): void => { parts.setMatrixAt(i, matrix); });
  parts.castShadow = parts.receiveShadow = true;
  parts.computeBoundingSphere();
  parent.add(parts);
}

function label(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number,
  color: string = '#f2faff', weight: number = 500): void {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function cluster(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const glow = ctx.createLinearGradient(0, 0, 0, h);
  glow.addColorStop(0, '#07111e');
  glow.addColorStop(.7, '#102a37');
  glow.addColorStop(1, '#040910');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  for (const side of sides) {
    const x = w / 2 + side * 300;
    const y = 196;
    for (let j = 0; j <= 56; j++) {
      const a = Math.PI * (.76 + j * 1.48 / 56);
      const r = j % 7 === 0 ? 119 : 132;
      ctx.strokeStyle = j > 48 ? '#f98345' : j % 7 === 0 ? '#bcefff' : '#597583';
      ctx.lineWidth = j % 7 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      ctx.lineTo(x + Math.cos(a) * 140, y + Math.sin(a) * 140);
      ctx.stroke();
    }
    ctx.strokeStyle = '#40e5d5';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, y, 150, .76 * Math.PI, (side < 0 ? .79 : 1.94) * Math.PI);
    ctx.stroke();
    label(ctx, side < 0 ? '0' : '80', x, y - 3, 90, '#ffffff', 600);
    label(ctx, side < 0 ? 'km/h' : '%', x, y + 61, 25, '#96b9cd');
  }
  label(ctx, 'P', w / 2, 60, 48, '#ffffff', 600);
  label(ctx, 'READY', w / 2, 112, 20, '#71e8b3');
  ctx.strokeStyle = '#8ba4b0';
  ctx.lineWidth = 4;
  for (const side of sides) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + side * 31, 159);
    ctx.lineTo(w / 2 + side * 114, 329);
    ctx.stroke();
  }
  ctx.fillStyle = '#8bb8c2';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 31, 226, 62, 81, 14);
  ctx.fill();
  ctx.fillStyle = '#123146';
  ctx.fillRect(w / 2 - 25, 244, 50, 28);
  ctx.fillStyle = '#fc7052';
  ctx.fillRect(w / 2 - 26, 294, 52, 5);
}

function navigation(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#08111c';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(18, 56, 668, 411, 21);
  ctx.clip();
  ctx.fillStyle = '#162b39';
  ctx.fillRect(0, 0, 700, 480);
  ctx.translate(340, 235);
  ctx.rotate(-.34);
  ctx.fillStyle = '#135269';
  ctx.fillRect(115, -400, 78, 800);
  for (let i = -6; i <= 6; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#496074' : '#324a5a';
    ctx.fillRect(-460, i * 63, 920, i % 3 === 0 ? 9 : 4);
    ctx.fillRect(i * 90, -420, 4, 840);
  }
  ctx.lineWidth = 13;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#48ddda';
  ctx.beginPath();
  ctx.moveTo(0, 80);
  ctx.lineTo(0, 0);
  ctx.lineTo(-90, 0);
  ctx.lineTo(-90, -126);
  ctx.lineTo(92, -126);
  ctx.stroke();
  ctx.fillStyle = '#ffb469';
  ctx.beginPath();
  ctx.arc(92, -126, 15, 0, tau);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, 45);
  ctx.lineTo(24, 102);
  ctx.lineTo(0, 91);
  ctx.lineTo(-24, 102);
  ctx.fill();
  ctx.restore();
  label(ctx, 'NAVIGATION', 106, 31, 19, '#93deee', 600);
  label(ctx, '12:00', 942, 31, 22);
  ctx.fillStyle = '#192e3d';
  ctx.beginPath();
  ctx.roundRect(700, 56, 304, 411, 20);
  ctx.fill();
  label(ctx, 'ENERGY', 852, 111, 21, '#afbdce', 600);
  ctx.strokeStyle = '#354b5b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(852, 255, 95, 0, tau);
  ctx.stroke();
  ctx.strokeStyle = '#67e0be';
  ctx.beginPath();
  ctx.arc(852, 255, 95, -half, -half + .8 * tau);
  ctx.stroke();
  label(ctx, '80%', 852, 255, 46);
  label(ctx, 'ECO', 852, 401, 23, '#7ae1ba');
  label(ctx, '22°', 83, 515, 32);
  label(ctx, 'AUTO', 237, 515, 21, '#6fd4d3');
  label(ctx, 'A/C', 789, 515, 21, '#6fd4d3');
  label(ctx, '22°', 943, 515, 32);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === 2 ? '#63dace' : '#7093ac';
    ctx.beginPath();
    ctx.roundRect(368 + 65 * i, 501, 28, 28, 8);
    ctx.fill();
  }
}

function veneer(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#613721';
  ctx.fillRect(0, 0, w, h);
  for (let y = -10; y < h + 10; y++) {
    ctx.strokeStyle = y % 3 ? 'rgba(216,148,87,.30)' : 'rgba(38,12,7,.39)';
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      ctx.lineTo(x, y + Math.sin(.012 * x + y * .08) * 3 + Math.cos(.021 * x + y * 4.7) * 1.5);
    }
    ctx.stroke();
  }
}

function panel(parent: T.Group, point: Point, width: number, height: number, tilt: number, paint: Paint): void {
  const wood = paint === veneer;
  const map = typeof document === 'undefined' ? null : canvasMap(1024, Math.round(1024 * height / width), paint);
  const material = wood ? metal(map ? 0xffffff : 0x774025, .06, .36, { map })
    : new T.MeshBasicMaterial({ color: map ? 0xffffff : 0x102431, map, toneMapped: false });
  const face = mesh(parent, new T.PlaneGeometry(width, height), material, ...point, false);
  face.rotation.set(-tilt, -half, 0, 'YXZ');
}

/** 前排座椅以坐垫中心为基准，靠背后倾，头枕避开驾驶视点。 */
function seat(s: Solids): void {
  s.pad(0, .438, 0, .453, .102, .456, .039, black);
  s.pad(.008, .516, 0, .537, .14, .501, .067, saddle, -.065);
  s.pad(.037, .568, 0, .446, .082, .336, .041, leather, -.055);
  s.pad(-.202, .819, 0, .15, .568, .472, .071, saddle, .218);
  s.pad(-.155, .828, 0, .11, .489, .332, .053, leather, .218);
  for (const side of sides) {
    s.pad(.008, .565, side * .205, .488, .142, .098, .046, leather, -.04, side * .18);
    s.pad(-.124, .819, side * .201, .172, .514, .116, .057, leather, .218, 0, -side * .26);
    s.tube([[-.055, .635, side * .143], [-.089, .786, side * .146], [-.131, .98, side * .137],
      [-.154, 1.057, side * .124]], .003, seam);
    s.tube([[-.098, .617, side * .142], [.098, .606, side * .142], [.221, .6, side * .137]], .002, seam);
    s.add(new T.CylinderGeometry(.009, .009, .124, 8), alloy, -.26, 1.102, side * .064);
  }
  for (let i = 0; i < 5; i++) {
    const y = .667 + i * .076;
    const x = -.099 - (y - .828) * .221;
    s.tube([[x, y, -.139], [x + .003, y - .009, 0], [x, y, .139]], .0024, saddle, 6);
  }
  s.pad(-.269, 1.195, 0, .149, .201, .263, .068, leather, .089);
  s.tube([[-.213, 1.134, -.097], [-.19, 1.131, 0], [-.213, 1.134, .097]], .0021, seam);
}

function upholstery(s: Solids): void {
  s.pad(-.831, .496, 0, .476, .164, 1.31, .072, saddle);
  s.pad(-1.077, .751, 0, .171, .529, 1.31, .078, saddle, .256);
  for (const side of sides) {
    const z = side * .379;
    s.pad(-.82, .563, z, .425, .083, .408, .04, leather);
    s.pad(-1.021, .749, z, .127, .464, .41, .057, leather, .256);
    s.pad(-1.147, 1.059, z, .156, .198, .258, .059, leather);
    // 前左门的内衬随门总成移动，车内只绘制后门一段。
    s.pad(side > 0 ? -.605 : -.019, .636, side * .724, side > 0 ? .73 : 1.93, .434, .081, .038, graphite);
    s.pad(side > 0 ? -.605 : -.05, .68, side * .69, side > 0 ? .65 : 1.758, .183, .062, .028, leather);
    for (const x of [-.556, .306]) {
      if (side > 0 && x > 0) continue;
      s.pad(x, .588, side * .65, .512, .087, .108, .033, saddle);
      s.pad(x + .038, .735, side * .654, .197, .045, .025, .012, black);
      s.pad(x + .044, .742, side * .64, .155, .018, .014, .006, alloy);
    }
  }
  s.pad(.128, .451, 0, 1.239, .312, .258, .049, graphite);
  s.pad(.08, .601, 0, 1.081, .041, .241, .02, black);
  s.pad(-.209, .634, 0, .4, .091, .25, .043, saddle);
  s.pad(-.209, .662, 0, .394, .06, .235, .028, leather);
  s.pad(.351, .657, -.032, .068, .091, .062, .022, alloy, -.19);
  s.pad(.347, .695, -.032, .091, .042, .074, .021, black, -.19);
  s.pad(.898, .685, 0, .398, .382, 1.443, .068, black);
  s.pad(.843, .856, 0, .47, .138, 1.473, .063, graphite);
  s.pad(.636, .756, 0, .113, .107, 1.418, .037, black);
  s.pad(.865, .931, .345, .308, .104, .415, .049, black);
  s.pad(.697, .97, .345, .059, .156, .368, .026, black, -.19);
  s.pad(.548, .857, -.024, .043, .22, .393, .021, alloy, -.234);
  s.pad(.542, .859, -.024, .04, .217, .388, .019, black, -.234);
  s.pad(.471, 1.347, 0, .042, .074, .24, .02, black);
  s.pad(.449, 1.347, 0, .006, .061, .228, .003, 0x79929d);
}

/** 方向盘本地 +Z 朝向驾驶员。 */
function wheelControls(s: Solids): void {
  s.add(new T.TorusGeometry(.174, .019, 10, 52), black, 0, 0, 0);
  s.add(new T.TorusGeometry(.159, .0018, 5, 52), seam, 0, 0, .011);
  s.add(new T.TorusGeometry(.174, .0037, 5, 52), 0x6d3824, 0, 0, .016);
  s.pad(0, -.099, -.003, .055, .137, .034, .016, alloy);
  s.pad(0, -.094, .01, .033, .127, .019, .009, black);
  for (const side of sides) {
    s.pad(side * .108, -.013, 0, .127, .058, .039, .018, alloy, side * .138);
    s.pad(side * .104, -.009, .017, .086, .051, .022, .011, black, side * .138);
    s.pad(side * .115, -.01, .031, .019, .027, .006, .003, graphite);
    for (const y of [-.018, -.004]) {
      s.pad(side * .093, y, .03, .012, .003, .002, .001, alloy);
    }
    s.pad(side * .119, .035, -.037, .038, .093, .012, .006, alloy, -side * .27);
    s.pad(side * .165, .054, .002, .043, .063, .042, .021, black, side * .331);
  }
  s.pad(0, -.007, .018, .152, .116, .063, .03, graphite);
  s.pad(0, -.006, .031, .148, .109, .049, .024, black);
  for (const side of sides) s.pad(side * .009, -.004, .057, .007, .028, .004, .002, alloy, -side * .584);
}

function cabinDetail(b: Batch): void {
  const ambient = lit(0x72ded3, .92);
  b.box(.002, .312, 0, 2.268, .087, 1.411, black);
  // 装门前从外侧可以看到门槛，内饰地板需与车身侧围相接。
  b.box(.36, .306, .776, 1.18, .105, .178, black);
  b.box(.36, .358, .785, .937, .008, .083, alloy);
  b.box(-1.107, .51, 0, .088, .36, 1.334, black);
  b.box(.638, .782, 0, .114, .079, 1.411, saddle);
  b.box(.615, .821, -.024, .158, .152, .24, black);
  b.box(.63, .67, 0, .149, .107, .292, graphite, 0, 0, -.26);
  b.box(.577, .822, 0, .011, .005, 1.375, ambient);
  b.box(.577, .749, 0, .01, .008, 1.375, alloy);
  b.pipe([.407, .838, .345], [.721, .747, .345], .048, black, 16);
  b.pipe([.469, 1.367, 0], [.51, 1.414, 0], .011, black, 8);
  for (const side of sides) {
    b.box(side > 0 ? -.605 : -.05, .793, side * .682, side > 0 ? .65 : 1.792, .005, .008, ambient);
    b.box(side > 0 ? -.605 : -.05, .803, side * .682, side > 0 ? .65 : 1.792, .012, .009, alloy);
    b.box(.199, .615, side * .118, .773, .008, .008, alloy);
    b.box(.091, .38, side * .388, .634, .07, .366, graphite);
    b.box(-.074, .512, side * .143, .058, .095, .036, black, 0, 0, -.19);
    b.box(-.066, .561, side * .143, .04, .011, .031, 0xc14228, 0, 0, -.19);
    const z = side * .574;
    b.box(.596, .865, z, .042, .069, .157, alloy);
    b.box(.588, .866, z, .031, .061, .149, black);
    for (let j = 0; j < 4; j++) b.box(.571, .846 + j * .013, z, .012, .004, .138, graphite);
    b.box(.568, .864, z, .015, .012, .032, alloy);
    for (let i = 0; i < 21; i++) {
      b.box(-.37 + .016 * i, .69, side * .08, .009, .002, .002, seam);
      b.box(.628, .914, side * (.035 + .03 * i), .002, .002, .018, seam);
    }
    b.pipe([.472, .823, .345], [.478, .832, .345 + side * .202], .009, graphite, 8);
    b.box(.47, .838, .345 + side * .177, .035, .023, .07, black);
    b.box(.83, .423, .353 + side * .067, .016, .118, side < 0 ? .089 : .055, alloy, 0, 0, -.39);
    for (let j = 0; j < 4; j++) {
      b.box(.802 + j * .009, .389 + j * .022, .353 + side * .067, .012, .01, .046, black, 0, 0, -.39);
    }
  }
  for (const x of [.064, .188]) {
    b.disc(x, .623, 0, .057, .006, alloy, 32);
    b.disc(x, .626, 0, .052, .004, black, 32);
  }
  b.disc(.334, .634, .064, .032, .027, alloy, 32);
  b.disc(.334, .648, .064, .029, .005, black, 32);
  for (let i = 0; i < 6; i++) b.box(.563, .668, -.124 + i * .049, .037, .021, .041, graphite, 0, 0, -.26);
}

export function buildCabin(fabric: Fabric): T.Group {
  const group = new T.Group();
  group.name = '座舱';
  const b = fabric.batch(group);
  cabinDetail(b);
  b.flush();
  castParts(fabric, group, 'seats', seat, .025, .67,
    sides.map((side: number): T.Matrix4 => new T.Matrix4().makeTranslation(.012, 0, side * .393)));
  castParts(fabric, group, 'trim', upholstery, .055, .61, [new T.Matrix4()]);
  const steering = new T.Matrix4().makeRotationFromEuler(new T.Euler(-.273, -half, 0, 'YXZ'));
  castParts(fabric, group, 'steering', wheelControls, .14, .51, [steering.setPosition(.397, .843, .345)]);
  panel(group, [.665, .976, .345], .333, .124, .19, cluster);
  panel(group, [.521, .864, -.024], .367, .197, .234, navigation);
  panel(group, [.58, .784, 0], 1.373, .06, 0, veneer);
  return group;
}

const axles = [-1.42, 1.46];

function rubber(s: Solids): void {
  // 轮胎外侧壁、胎肩和三道排水槽使用同一条闭合截面。
  s.profile([
    [.23, -.097], [.248, -.108], [.284, -.11], [.312, -.106], [.332, -.095], [.346, -.081],
    [.35, -.067], [.35, -.05], [.342, -.049], [.342, -.042], [.35, -.041], [.35, -.004],
    [.342, -.003], [.342, .003], [.35, .004], [.35, .041], [.342, .042], [.342, .049],
    [.35, .05], [.35, .067], [.346, .081], [.332, .095], [.312, .106], [.284, .11],
    [.248, .108], [.23, .097], [.23, -.097],
  ], 0x14171b, 64);
  for (const r of [.254, .302]) s.add(new T.TorusGeometry(r, .0017, 4, 56), 0x232528, 0, 0, .108);
}

function spoke(s: Solids, path: [number, number][], angle: number, z: number, depth: number, tint: number): void {
  const shape = new T.Shape(path.map(([x, y]: [number, number]): T.Vector2 => new T.Vector2(x, y)));
  const extrusion = new T.ExtrudeGeometry(shape, {
    depth, bevelThickness: .0013, bevelSize: .0014, bevelSegments: 1, curveSegments: 1,
  });
  s.add(extrusion, tint, 0, 0, z, 0, 0, angle);
}

function forgedWheel(s: Solids): void {
  s.profile([[.22, -.098], [.239, -.098], [.239, .096], [.237, .104], [.228, .104],
    [.218, .091], [.22, -.098]], 0x363d44);
  s.profile([[.229, .102], [.237, .102], [.239, .106], [.228, .106], [.229, .102]], alloy);
  s.profile([[.082, .023], [.185, .023], [.185, .048], [.082, .048], [.082, .023]], 0x8d9296);
  s.add(new T.CylinderGeometry(.093, .093, .052, 32), 0x373f45, 0, 0, .033, half);
  for (const r of [.105, .142, .175]) s.add(new T.TorusGeometry(r, .001, 3, 40), 0x666a6e, 0, 0, .048);
  s.pad(-.153, .018, .033, .081, .151, .07, .022, 0xb52615, -.132);
  s.pad(-.155, .017, .067, .054, .093, .007, .003, 0xe14120, -.132);
  for (let i = 0; i < 5; i++) {
    const a = i * tau / 5;
    spoke(s, [[.036, -.029], [.099, -.022], [.209, -.064], [.222, -.031], [.133, .001],
      [.218, .049], [.209, .079], [.094, .028], [.036, .027]], a, .074, .019, 0x222a31);
    spoke(s, [[.059, -.02], [.096, -.015], [.213, -.058], [.219, -.046], [.1, .002],
      [.06, .005]], a, .094, .006, 0xe3e8eb);
    spoke(s, [[.069, .009], [.114, .005], [.213, .057], [.209, .07], [.106, .023],
      [.069, .02]], a, .094, .006, alloy);
  }
  s.add(new T.CylinderGeometry(.067, .071, .037, 32), 0x535d64, 0, 0, .081, half);
  s.add(new T.CylinderGeometry(.062, .062, .004, 32), graphite, 0, 0, .1, half);
  s.add(new T.CylinderGeometry(.03, .03, .005, 24), alloy, 0, 0, .103, half);
  s.add(new T.CylinderGeometry(.025, .025, .006, 6), 0x5b6871, 0, 0, .107, half);
  s.add(new T.CylinderGeometry(.014, .014, .001, 6), black, 0, 0, .11, half);
}

function wheelDetail(b: Batch, x: number, side: number): void {
  const z = side * .817;
  for (let i = 0; i < 5; i++) {
    const a = tau * i / 5;
    const cx = x + side * .046 * Math.cos(a);
    const cy = .35 + .046 * Math.sin(a);
    b.disc(cx, cy, z + side * .103, .012, .004, black, 8, half);
    b.disc(cx, cy, z + side * .106, .008, .007, alloy, 6, half);
  }
  for (let i = 0; i < 24; i++) {
    for (const r of [.123, .163]) {
      const a = tau * i / 24 + r * 2.5;
      b.disc(x + r * Math.cos(a), .35 + r * Math.sin(a), z + side * .048, .005, .002, 0x282d34, 6, half);
    }
  }
  for (let i = 0; i < 42; i++) {
    const a = tau * i / 42;
    for (const edge of sides) {
      b.box(x + .3498 * Math.cos(a), .35 + .3498 * Math.sin(a), z + edge * .059,
        .001, .006, .021, 0x060808, 0, 0, a);
    }
  }
}

function chassisCast(s: Solids): void {
  s.pad(.012, .218, 0, 2.316, .153, 1.299, .045, 0x57636b);
  s.pad(.012, .294, 0, 2.292, .031, 1.252, .015, graphite);
  for (const x of axles) {
    const dir = Math.sign(x);
    s.pad(x, .32, 0, .517, .297, .703, .064, 0x5e6970);
    s.pad(x + dir * .061, .514, 0, .393, .128, .528, .044, 0x8c999e);
    s.pad(x + dir * .48, .322, 0, .154, .114, 1.153, .036, 0x3a424a);
    for (const side of sides) {
      const z = side * .558;
      const points: Point[] = [];
      for (let i = 0; i <= 50; i++) {
        const a = i * tau / 10;
        points.push([x + .064 * Math.cos(a), .393 + i * .0047, z + .064 * Math.sin(a)]);
      }
      s.tube(points, .009, 0xbc6127, 60);
      s.tube([[x - dir * .352, .3, side * .19], [x - dir * .248, .425, side * .195],
        [x - dir * .244, .489, side * .188], [x - dir * .142, .509, side * .198]], .016, 0xf78126);
    }
  }
}

function suspension(b: Batch, x: number, side: number): void {
  const dir = Math.sign(x);
  const z = side * .558;
  b.box(x + dir * .162, .295, side * .422, .899, .097, .099, 0x404950);
  b.box(x + dir * .609, .312, side * .422, .18, .103, .116, 0x626c72);
  b.pipe([x, .349, side * .328], [x, .35, side * .781], .043, 0x424b50, 16);
  b.pipe([x, .35, side * .594], [x, .35, side * .698], .069, black, 16);
  for (const arm of sides) {
    b.pipe([x + arm * .244, .243, side * .378], [x, .24, side * .675], .026, 0x9aa2a7, 8);
    b.pipe([x + arm * .165, .462, side * .371], [x, .466, side * .665], .019, graphite, 8);
  }
  b.pipe([x, .228, side * .675], [x, .476, side * .665], .03, 0x657078, 8);
  b.disc(x, .36, z, .039, .259, 0x353f48, 16);
  b.disc(x, .552, z, .023, .198, alloy, 16);
  b.disc(x, .389, z, .082, .024, graphite, 16);
  b.disc(x, .636, z, .083, .028, graphite, 16);
}

export function buildChassis(fabric: Fabric): T.Group {
  const group = new T.Group();
  group.name = '底盘与轮组';
  const b = fabric.batch(group);
  const wheels: T.Matrix4[] = [];
  for (const side of sides) {
    b.box(.017, .233, side * .651, 2.31, .141, .072, 0x353f48);
    b.box(.017, .224, side * .688, 2.243, .027, .008, alloy);
    for (let j = 0; j < 13; j++) {
      b.disc(-1.054 + j * .178, .264, side * .689, .011, .008, alloy, 6, half);
    }
    for (const x of axles) {
      wheels.push(new T.Matrix4().makeRotationY(side < 0 ? Math.PI : 0).setPosition(x, .35, side * .817));
      wheelDetail(b, x, side);
      suspension(b, x, side);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = -1.022 + i * .297;
    b.box(x, .148, 0, .041, .042, 1.289, 0x303942);
    b.box(x, .319, 0, .059, .027, 1.25, 0x747e84);
  }
  for (const x of axles) {
    for (let i = 0; i < 9; i++) b.box(x + Math.sign(x) * .062, .581, i * .053 - .212, .321, .026, .019, 0x667279);
    b.box(x + Math.sign(x) * .66, .324, 0, .085, .131, 1.241, 0x444c53);
  }
  b.flush();
  castParts(fabric, group, 'underbody', chassisCast, .52, .45, [new T.Matrix4()]);
  castParts(fabric, group, 'tyres', rubber, .015, .82, wheels);
  castParts(fabric, group, 'rims', forgedWheel, .66, .286, wheels);
  return group;
}
