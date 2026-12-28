import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { belt, deck, drop, pickup, shelf } from "./transport.ts";

type Dimensions = [number, number, number];

function block(group: T.Group, material: T.Material, size: Dimensions, position: Dimensions): void {
  const box = new T.Mesh(new T.BoxGeometry(...size), material);
  box.position.set(...position);
  group.add(box);
}

const steel = (color: number): T.MeshStandardMaterial => new T.MeshStandardMaterial({ color, metalness: 0.36, roughness: 0.45 });

function rollers(group: T.Group, start: number, end: number, height: number, z: number): void {
  const frame = steel(0x254764);
  const silver = steel(0xbdccdb);
  const roll = new T.CylinderGeometry(0.058, 0.058, 0.93, 12);
  for (let x = start + 0.075; x < end; x += 0.145) {
    const roller = new T.Mesh(roll, silver);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(x, height - 0.058, z);
    group.add(roller);
  }
  for (const side of [-0.5, 0.5]) {
    block(group, frame, [end - start, 0.14, 0.08], [(start + end) / 2, height - 0.09, z + side]);
    for (const x of [start + 0.18, end - 0.18]) {
      block(group, frame, [0.08, height - 0.1, 0.08], [x, height / 2, z + side]);
    }
  }
}

/** 下层留出送货巷道，包裹进入库位后由后方挡板遮住。 */
export function buildRack(rack: T.Group, conveyor: T.Group): void {
  const post = steel(0x226a9a);
  const beam = steel(0xed8c29);
  const pallet = steel(0x7993a8);
  const packing = new T.MeshStandardMaterial({ color: 0xcd975a });
  const wrapping = new T.MeshStandardMaterial({ color: 0xf4e0ba });
  const strip = new T.MeshBasicMaterial({ color: 0x55efff });
  const x = 9.48;
  rollers(conveyor, -10.1, pickup.x - 0.56, belt, pickup.z);
  // 辊筒下方的承托板覆盖整段输送面，点在辊筒之间也会选中输送带。
  const end = pickup.x - 0.56;
  block(conveyor, post, [end + 16.4, 0.065, 1.05], [(end - 16.4) / 2, belt - 0.17, pickup.z]);
  rollers(rack, drop.x + 0.56, 12.25, shelf, drop.z);
  for (let i = -2; i <= 3; i++) {
    const z = drop.z + (i - 0.5) * 1.47;
    for (const dx of [-0.82, 0.82]) {
      block(rack, post, [0.095, 4.05, 0.095], [x + dx, 2.1, z]);
      block(rack, beam, [0.16, 0.48, 0.16], [x + dx, 0.34, z]);
    }
    for (const y of [0.28, 1.99, 3.23, 4.05]) block(rack, post, [1.66, 0.075, 0.06], [x, y, z]);
  }
  for (const y of [0.28, 1.99, 3.23]) {
    for (const dx of [-0.82, 0.82]) block(rack, beam, [0.09, 0.12, 7.42], [x + dx, y, drop.z]);
    for (let col = -2; col <= 2; col++) {
      const z = drop.z + col * 1.47;
      block(rack, pallet, [1.58, 0.06, 1.44], [x, y + 0.03, z]);
      if ((col === 0 && y < 1) || (col === 1 && y > 3)) continue;
      for (const dz of [-0.32, 0.32]) {
        block(rack, packing, [1.28, 0.66, 0.59], [x, y + 0.395, z + dz]);
        block(rack, wrapping, [1.29, 0.67, 0.065], [x, y + 0.395, z + dz]);
        block(rack, wrapping, [0.01, 0.14, 0.18], [x - 0.644, y + 0.48, z + dz + 0.13]);
      }
    }
  }
  block(rack, strip, [0.08, 0.08, 1.36], [x - 0.87, 1.88, drop.z]);
  block(rack, post, [2.2, 0.1, 1.25], [11.55, 1.89, drop.z]);
  block(rack, post, [0.1, 0.92, 1.25], [12.63, 1.42, drop.z]);
  for (const side of [-0.62, 0.62]) block(rack, post, [2.2, 0.92, 0.09], [11.55, 1.42, drop.z + side]);
}

export interface Chassis {
  lift: T.Group;
  wheels: T.Group[];
}

export function buildLift(agv: T.Group): Chassis {
  const lift = new T.Group();
  const dark = steel(0x183146);
  const signal = new T.MeshBasicMaterial({ color: 0x00f5fc });
  const wheels: T.Group[] = [];
  const silver = steel(0x91b6cd);
  const rubber = new T.MeshStandardMaterial({ color: 0x081322, roughness: 0.78 });
  const amber = new T.MeshStandardMaterial({ color: 0xffb329, emissive: 0x602b00 });
  const tire = new T.CylinderGeometry(0.137, 0.137, 0.079, 24).rotateX(Math.PI / 2);
  const hub = new T.CylinderGeometry(0.082, 0.082, 0.086, 16).rotateX(Math.PI / 2);
  const rim = new T.CylinderGeometry(0.044, 0.044, 0.09, 18).rotateX(Math.PI / 2);
  const plate = new T.Group();
  block(lift, dark, [1.07, 0.08, 0.98], [0, deck - 0.045, 0]);
  for (let i = -3; i <= 3; i++) block(lift, silver, [0.98, 0.01, 0.059], [0, deck - 0.005, i * 0.132]);
  // 前端扫描窗和两侧行车灯与底盘相连，顶升平台只沿竖直方向运动。
  block(plate, dark, [0.05, 0.163, 0.89], [0.691, 0.375, 0]);
  block(plate, rubber, [0.05, 0.117, 0.54], [0.699, 0.366, 0]);
  block(plate, signal, [0.012, 0.029, 0.41], [0.728, 0.36, 0]);
  for (const side of [-1, 1]) {
    block(plate, dark, [1.33, 0.085, 0.036], [0, 0.42, side * 0.5]);
    block(plate, signal, [0.68, 0.03, 0.045], [0, 0.421, side * 0.5]);
    for (const axle of [-0.404, 0.404]) {
      const wheel = new T.Group();
      wheel.position.set(axle, 0.237, side * 0.506);
      wheel.add(new T.Mesh(tire, rubber), new T.Mesh(hub, silver), new T.Mesh(rim, dark));
      block(wheel, amber, [0.064, 0.012, 0.008], [0, 0, side * 0.047]);
      agv.add(wheel);
      wheels.push(wheel);
    }
    for (let i = -2; i <= 2; i++) {
      block(plate, dark, [0.025, 0.065, 0.025], [i * 0.065, 0.313, side * 0.5]);
    }
    for (let i = 0; i < 4; i++) {
      block(plate, amber, [0.052, 0.04, 0.09], [0.64, 0.53, side * (0.11 + i * 0.108)]);
    }
    block(lift, dark, [0.16, 0.46, 0.2], [side * 0.33, deck - 0.26, 0]);
    block(plate, signal, [0.045, 0.065, 0.16], [0.704, 0.31, side * 0.32]);
  }
  batchStatic(plate);
  batchStatic(lift);
  agv.add(lift, plate);
  return { lift, wheels };
}

export function buildCargo(): T.Group {
  const cargo = new T.Group();
  const wrap = new T.MeshStandardMaterial({ color: 0xe4b773 });
  const label = new T.MeshStandardMaterial({ color: 0xf6f9fa });
  const ink = new T.MeshStandardMaterial({ color: 0x19293a });
  block(cargo, new T.MeshStandardMaterial({ color: 0xda9041 }), [0.78, 0.63, 0.72], [0, 0.315, 0]);
  block(cargo, wrap, [0.094, 0.637, 0.728], [0, 0.315, 0]);
  block(cargo, label, [0.18, 0.009, 0.27], [0.205, 0.633, 0.095]);
  for (const side of [-1, 1]) {
    block(cargo, label, [0.24, 0.17, 0.012], [0.188, 0.35, side * 0.36]);
    for (const x of [0.12, 0.15, 0.174, 0.211, 0.237, 0.26]) {
      block(cargo, ink, [0.012, 0.08, 0.015], [x, 0.36, side * 0.36]);
    }
  }
  return cargo;
}

/** 同一静态设备按材质合批。先将子网格烘焙到设备局部空间，保留整台设备的拾取边界。 */
export function batchStatic(group: T.Group): void {
  const batches = new Map<T.Material, T.Mesh[]>();
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  group.traverse((object: T.Object3D): void => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material) || object.children.length > 0) return;
    const meshes = batches.get(object.material) ?? [];
    meshes.push(object);
    batches.set(object.material, meshes);
  });
  for (const [material, meshes] of batches) {
    if (meshes.length < 2) continue;
    const pieces = meshes.map((mesh: T.Mesh): T.BufferGeometry => {
      const geometry = mesh.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
      return geometry;
    });
    const merged = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    if (!merged) continue;
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    group.add(new T.Mesh(merged, material));
  }
}
