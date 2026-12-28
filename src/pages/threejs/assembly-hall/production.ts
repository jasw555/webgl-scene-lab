import * as T from "three";
import { Fabric, mount } from "../../../shared/threejs/effects/fabric.ts";
import { buildHall } from "./hall.ts";
import { buildBody } from "./body.ts";
import { buildChassis, buildCabin } from "./vehicle.ts";
import { buildRobot } from "./robot.ts";
import { arms, command } from "./kinematics.ts";
import { type Cycle, fitment, slotOf, carrierX, datum, hinge, grip, step } from "./cycle.ts";
import { processEffect, coat } from "./processEffects.ts";
import { contactPatch, doorPivot, feeder, rails } from "./fixtures.ts";

export interface Device {
  id: string;
  status: string;
  anchor: T.Object3D;
  point: T.Object3D;
  meshes: T.Mesh[];
  side: number;
  radius: number;
  slot: number;
}
export interface Production {
  devices: Device[];
  update(c: Cycle): void;
}

export function buildProduction(scene: T.Scene): Production {
  const fabric = new Fabric();
  const hall = buildHall(scene, fabric);
  const contact = contactPatch();
  rails(scene, fabric);
  const devices: Device[] = [];

  function register(root: T.Group, id: string, anchor: T.Object3D, point: T.Object3D, radius: number, side = 1): Device {
    const meshes: T.Mesh[] = [];
    root.traverse((node: T.Object3D): void => {
      if (node instanceof T.Mesh && !node.material.transparent) meshes.push(node);
    });
    const device = { id, anchor, point, radius, side, meshes, status: "", slot: 0 };
    devices.push(device);
    return device;
  }

  const robots = arms.map((spec) => {
    const robot = buildRobot(fabric, spec.id, spec.kind);
    scene.add(robot.root);
    contact(robot.root, 1.57, 1.55);
    const focus = mount(robot.root, 0, 1.55, -.73 * spec.side);
    const device = register(robot.root, spec.id, robot.elbow, focus, 5.92, spec.side);
    const effect = processEffect(robot.tool, spec.kind);
    return { robot, spec, device, effect };
  });
  const lift = register(hall.lift, "L01", mount(hall.lift, 0, .48, .59), mount(hall.lift, 0, .62, 0), 4.9);
  const vehicle = buildBody(fabric, false);
  const cabin = buildCabin(fabric);
  const chassis = buildChassis(fabric);
  const spare = feeder(scene, fabric, vehicle.door);
  const main = Array.from({ length: 5 }, (_: unknown, i: number) => {
    const root = mount(scene);
    const shell = vehicle.shell.clone();
    const door = vehicle.door.clone();
    const base = chassis.clone();
    shell.position.y = datum;
    const interior = cabin.clone();
    interior.position.y = datum;
    const skid = i ? hall.pallet.clone() : hall.pallet;
    root.add(shell, door, base, interior, skid);
    const roof = mount(root, 0, 2.33, 0);
    const car = register(shell, "V0" + (i + 1), roof, mount(root, 0, 1.56, 0), 7.1);
    const wheel = register(base, "C0" + (i + 1), mount(base, 1.46, .35, .92), mount(base, .45, .38, 0), 5.4);
    const panel = register(door, "F0" + (i + 1), mount(door, -.47, .16, .04), mount(door, -.47, 0, .04), 4.55);
    const seat = register(interior, "S0" + (i + 1), mount(interior, .39, .92, .33), mount(root, 0, 1.72, 0), 4.2);
    return { root, shell, base, door, car, panel, wheel, seat, interior };
  });

  const bare = buildBody(fabric, true);
  const branch = Array.from({ length: 4 }, (_: unknown, i: number) => {
    const root = mount(scene);
    const shell = bare.shell.clone(), door = bare.door.clone();
    shell.add(door);
    shell.position.y = datum;
    root.add(shell, hall.pallet.clone());
    const paint = bare.paint.clone();
    shell.traverse((node: T.Object3D): void => {
      if (node instanceof T.Mesh && node.material === bare.paint) node.material = paint;
    });
    const device = register(shell, "B0" + (i + 1), mount(root, 0, 2.35, 0), mount(root, 0, 1.58, 0), 7.35);
    return { root, device, apply: coat(paint) };
  });

  // 内饰、细小紧固件和灯光无需重复渲染进阴影贴图，外壳承担遮光。
  for (const d of devices) for (const part of d.meshes) {
    if (d.id.startsWith("S") || part.material instanceof T.MeshBasicMaterial) part.castShadow = false;
  }
  function update(c: Cycle): void {
    const door = fitment(c);
    for (const { robot, spec, device, effect } of robots) {
      const op = command(spec, c, door);
      device.status = op.status;
      robot.apply(op);
      effect(op, c.time);
    }
    hall.lift.position.y = c.lift;
    lift.status = c.second < 1.5 ? "待举升" : c.second < 9.3 ? "底盘上升" : c.second < 14.5 ? "对位锁紧" : c.second < 17 ? "平台回落" : "等待进站";
    spare.position.z = -grip.z - .95 * (1 - step(c.second, 17, 23.6));
    for (const [i, item] of main.entries()) {
      const slot = slotOf(i, c.round, main.length);
      const x = carrierX(i, main.length, c);
      item.root.position.x = x;
      item.base.position.y = slot < 0 ? .58 : slot === 0 ? c.chassis : datum;
      item.door.visible = slot >= -1;
      if (slot === -1) doorPivot(item.door, door.hinge, door.yaw, x);
      else {
        item.door.position.copy(hinge);
        item.door.position.y += datum;
        item.door.rotation.y = 0;
      }
      item.panel.status = slot === -1 ? door.stage : "已安装";
      item.wheel.status = slot < 0 ? "随线待装" : slot === 0 && c.second < 9.3 ? "举升对接" : "合装完成";
      item.car.slot = slot;
      item.car.status = c.travel > 0 ? "向下一工位移送" : ["等待进站", "前门装配", "底盘合装", "光学质检", "整车出站"][slot + 2];
      item.seat.status = item.car.status;
    }
    for (const [i, item] of branch.entries()) {
      const slot = slotOf(i, c.round, branch.length);
      const x = carrierX(i, branch.length, c);
      item.root.position.set(x, 0, 8.8);
      item.apply(c, x, slot);
      item.device.slot = slot;
      item.device.status = c.travel > 0 ? "滑橇移送" : ["等待焊装", "车身焊装", "金属漆喷涂", "涂装完成"][slot + 2];
    }
  }
  return { devices, update };
}
