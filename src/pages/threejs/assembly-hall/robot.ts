import * as T from "three";
import { Fabric, mount, metal, mesh, sign } from "../../../shared/threejs/effects/fabric.ts";
import { tau } from "../../../shared/threejs/effects/math.ts";
import { solve, upper, fore, offset, type Operation, type Command } from "./kinematics.ts";

const orange = 0xed610f, dark = 0x192127, steel = 0x87929a, ring = 0x424a4e;
const half = Math.PI / 2;
type Batch = ReturnType<Fabric["batch"]>;

function axle(b: Batch, x: number, radius: number, depth: number): void {
  b.disc(x, 0, 0, radius, depth, orange, 28, half);
  for (const side of [-1, 1]) {
    const z = side * (depth / 2 + .012);
    b.disc(x, 0, z, radius * .79, .055, ring, 24, half);
    b.disc(x, 0, z + side * .04, radius * .61, .045, dark, 24, half);
    b.disc(x, 0, z + side * .067, radius * .41, .022, steel, 20, half);
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6;
      b.disc(x + radius * .7 * Math.cos(a), radius * .7 * Math.sin(a), z + side * .03, .016, .02, 0xd3cec2, 6, half);
    }
  }
}

function beam(root: T.Group, fabric: Fabric, length: number, size: number): T.Group {
  const part = mount(root);
  const b = fabric.batch(part);
  const outline = new T.Shape();
  outline.moveTo(0, size);
  outline.lineTo(length * .68, size * .83);
  outline.lineTo(length, size * .6);
  outline.lineTo(length, -size * .6);
  outline.lineTo(length * .72, -size * .86);
  outline.lineTo(0, -size);
  outline.closePath();
  const casting = new T.ExtrudeGeometry(outline, { depth: size * 1.38, bevelThickness: .028, bevelSize: .022, bevelSegments: 2 });
  casting.translate(0, 0, -size * .69);
  mesh(part, casting, metal(0xf56510, .31, .29));
  axle(b, 0, size * 1.39, size * 2.12);
  b.disc(length, 0, 0, size * .81, .32, orange, 24, half);
  for (const side of [-1, 1]) {
    const z = (size * .69 + .03) * side;
    b.round(.53 * length, 0, z, .64 * length, size * .84, .035, .016, 0xb53906);
    b.round(.53 * length, 0, z + .018 * side, .52 * length, size * .52, .034, .016, 0xff842a);
    b.box(.4 * length, 0, z + .04 * side, .19, size * .41, .01, dark);
    for (let i = 0; i < 3; i++) b.box(.4 * length - .053 + i * .05, 0, z + .05 * side, .023, .049, .01, 0xffcd54, 0, 0, -.28);
  }
  b.pipe([.32, size + .03, 0], [length - .24, size + .012, 0], .05, dark, 12);
  b.pipe([.24, size - .02, 0], [.32, size + .03, 0], .05, dark, 12);
  for (const u of [.32, .67]) b.box(u * length, size, 0, .06, .15, .15, ring);
  if (length === upper) {
    b.pipe([.1, -.31, 0], [1.17, -.24, 0], .084, dark);
    b.pipe([.78, -.27, 0], [1.31, -.19, 0], .049, steel);
  }
  b.flush();
  return part;
}

function toolHead(root: T.Group, fabric: Fabric, kind: Operation): T.Group {
  const tool = mount(root);
  const b = fabric.batch(tool);
  b.disc(0, 0, offset, .14, .34, orange, 24, half);
  b.disc(0, 0, .335, .137, .085, dark, 24, half);
  b.disc(0, 0, .277, .12, .053, steel, 24, half);
  if (kind === "door") {
    b.box(0, 0, .194, .74, .065, .085, ring);
    b.disc(0, 0, .22, .109, .15, dark, 20, half);
    for (const x of [-.32, .32]) {
      b.box(x, 0, .154, .072, .437, .084, 0xf9b632);
      for (const y of [-.171, .171]) {
        b.disc(x, y, .093, .033, .132, steel, 14, half);
        b.disc(x, y, .028, .068, .061, dark, 16, half);
        b.hoop(x, y, .003, .065, .009, 0x526268, 0, 0, 0, 16);
      }
    }
  } else if (kind === "scan") {
    b.round(0, 0, .154, .235, .19, .22, .035, dark);
    b.disc(0, 0, .042, .071, .078, steel, 20, half);
    b.disc(0, 0, 0, .058, .024, 0x0ac1fb, 18, half);
  } else {
    b.disc(0, 0, .21, .091, .145, ring, 18, half);
    b.disc(0, 0, .076, kind === "weld" ? .026 : .046, .153, kind === "weld" ? 0xe1a066 : steel, 12, half);
    if (kind === "weld") {
      b.box(.13, 0, .166, .233, .064, .066, 0xb95f33);
      b.pipe([.224, 0, .166], [.09, 0, 0], .029, 0xde965b);
    }
  }
  b.flush();
  return tool;
}

export interface Robot {
  root: T.Group;
  elbow: T.Group;
  tool: T.Group;
  apply(command: Command): void;
}

export function buildRobot(fabric: Fabric, id: string, kind: Operation): Robot {
  const root = new T.Group();
  const b = fabric.batch(root);
  b.round(0, .047, 0, .94, .094, .9, .03, ring);
  b.disc(0, .155, 0, .397, .16, orange, 32);
  b.disc(0, .267, 0, .347, .074, dark, 32);
  for (const x of [-.38, .38]) for (const z of [-.36, .36]) b.disc(x, .12, z, .046, .051, steel, 6);
  b.flush();
  const column = mount(root);
  const c = fabric.batch(column);
  c.disc(0, .386, 0, .34, .177, orange, 28);
  c.round(-.07, .643, 0, .485, .612, .53, .074, orange);
  c.round(-.323, .609, 0, .073, .25, .298, .022, dark);
  c.box(0, .554, .272, .31, .113, .018, dark);
  if (typeof document !== "undefined") sign(column, id, .22, .085, [0, .554, .286]);
  c.flush();
  const shoulder = beam(root, fabric, upper, .215);
  const elbow = beam(root, fabric, fore, .166);
  const tool = toolHead(root, fabric, kind);
  const light = new T.MeshBasicMaterial({ color: 0x36ffaa });
  const indicator = mesh(tool, new T.CylinderGeometry(.14, .14, .028, 24), light, 0, 0, .377, false);
  indicator.rotation.x = half;
  function apply(cmd: Command): void {
    const p = solve(cmd);
    root.position.copy(cmd.base);
    column.rotation.y = p.turn;
    shoulder.position.set(0, .94, 0);
    shoulder.rotation.set(0, p.turn, p.lift, "YXZ");
    elbow.position.copy(p.elbow).sub(cmd.base);
    elbow.rotation.set(0, p.turn, p.reach, "YXZ");
    tool.position.copy(cmd.tip).sub(cmd.base);
    tool.rotation.set(-cmd.elevation, cmd.yaw, cmd.spin, "YXZ");
    light.color.setHex(cmd.active ? 0x24ff94 : 0xecac36);
  }
  return { root, elbow, tool, apply };
}
