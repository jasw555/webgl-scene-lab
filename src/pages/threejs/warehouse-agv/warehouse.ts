// 仓储 GLB 及场景布置来源与 MIT 声明见 public/licenses/warehouse-agv.txt。
import * as T from "three";
import { batchStatic, buildCargo, buildLift, buildRack } from "./equipment.ts";
import { createGuide } from "./guide.ts";
import { siteIds, sites, type SiteId } from "./sites.ts";
import { pickup, belt as beltHeight, type Pose } from "./transport.ts";
import type { PickTargets } from "@/shared/threejs/effects/meshPicking";

export interface Warehouse extends PickTargets<SiteId> {
  root: T.Group;
  guide: T.Group;
  anchors: Map<SiteId, T.Object3D>;
  members: Map<SiteId, T.Mesh[]>;
  update(pose: Pose, seconds: number): void;
  setDay(day: boolean): void;
  dispose(): void;
}

export function disposeWarehouse(root: T.Object3D): void {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  root.traverse((object: T.Object3D): void => {
    if (!(object instanceof T.Mesh)) return;
    if (object instanceof T.InstancedMesh) object.dispose();
    geometries.add(object.geometry);
    for (const m of Array.isArray(object.material) ? object.material : [object.material]) materials.add(m);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

/** 使用独立加载的模型实例，保留原厂房、货车和分拣线，按交互对象重组层级。 */
export function createWarehouse(source: T.Group): Warehouse {
  const root = new T.Group();
  const hall = new T.Group();
  const pallets = new T.Group();
  const equipment = {
    agv: new T.Group(), belt: new T.Group(), rack: new T.Group(),
    sorting: new T.Group(), truck: new T.Group(), cold: new T.Group(),
  };
  const arms: T.Group[] = [];
  const movingTruck = source.getObjectByName("Truck_Moving_Road");
  const truckGlass = source.getObjectByName("Truck_Moving_Road_Glass");
  const agv = source.getObjectByName("AGV_Robot_01");
  const belt = source.getObjectByName("Conveyor_Dock1_System");
  if (!agv || !belt) throw new Error("缺少搬运设备节点");
  agv.position.set(0, 0.115, 0);
  agv.scale.setScalar(1.44);
  equipment.agv.add(agv);
  belt.scale.set(0.77, 1.06, 1);
  belt.position.x = -16.5 * (1 - belt.scale.x);
  equipment.belt.add(belt);
  // 以转台中心为局部原点，带动前臂、夹具和纸箱一起摆动。
  for (let i = 1; i <= 6; i++) {
    const prefix = "Workstation_Robot_0" + i + "_";
    const axis = source.getObjectByName(prefix + "Turntable");
    if (!axis) continue;
    const arm = new T.Group();
    arm.position.copy(axis.position);
    for (const node of [...source.children]) {
      if (node.name.startsWith(prefix) && !node.name.endsWith("Base")) arm.attach(node);
    }
    arms.push(arm);
  }
  if (movingTruck) root.add(movingTruck);
  for (const node of [...source.children]) {
    const name = node.name;
    if (/^(AGV_|Holo_|Ground_AGV|Exterior_Ground|Pallet_East_[01]_|Cargo_Line_East_Div)/.test(name)) continue;
    if (name === "Pallet_Zone_East") {
      for (const item of [...node.children]) {
        if (!/^Pallet_East_([01]_|[23]_2_)/.test(item.name)) pallets.add(item);
      }
      continue;
    }
    if (name.startsWith("Cargo_Line_")) node.position.y += 0.015;
    if (/^(Pallet_Zone_North|Cargo_Line_North)/.test(name)) node.position.z -= 1.04;
    if (name.startsWith("Pallet_")) pallets.add(node);
    else if (/^(Cold_|Snowflake)/.test(name)) equipment.cold.add(node);
    else if (/^(Conveyor_Line|Workstation)/.test(name)) equipment.sorting.add(node);
    else if (/^Truck_Stationary_Dock[23]/.test(name)) equipment.truck.add(node);
    else if (!("isLight" in node || "isCamera" in node)) hall.add(node);
  }
  // 剩余节点未上传 GPU。它们与保留节点共享材质，随加载结果一起回收。
  buildRack(equipment.rack, equipment.belt);
  const { lift, wheels } = buildLift(equipment.agv);
  const cargo = buildCargo();
  const guide = createGuide();
  for (const group of [pallets, hall, cargo, equipment.rack, equipment.sorting]) batchStatic(group);
  const incoming = cargo.clone();
  incoming.visible = false;
  root.add(incoming);
  equipment.sorting.add(...arms);
  root.add(hall, pallets, ...Object.values(equipment), cargo, guide);

  const glass = new T.MeshStandardMaterial({
    color: 0x64c1ff, transparent: true, opacity: 0.105, depthWrite: false, roughness: 0.2, side: T.DoubleSide,
  });
  const surfaces = new Map<string, T.MeshStandardMaterial>();
  root.traverse((o: T.Object3D): void => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
    const mat = o.material;
    surfaces.set(mat.name, mat);
    if (mat.name === "Mat_Glass_Cyan") {
      o.material = glass;
      return;
    }
    if (mat.name === "Mat_Cargo_Zone_Yellow") mat.emissive.setHex(0xa66109);
    if (mat.name === "Mat_AGV_Blue") mat.color.setHex(0x007ad5);
    if (mat.name === "Mat_Truck_Cab") mat.color.setHex(0x1553b9);
    if (mat.name === "Mat_Blue_Line") mat.emissive.setHex(0x00f6ff);
    if (mat.name === "Mat_Mullion_Dark") mat.color.setHex(0x14304a);
    if (mat.name === "Mat_Floor_Dark") { mat.roughness = 0.73; mat.metalness = 0.08; }
    o.castShadow = !/Floor|Road|Mullion|Line|Shutter/.test(mat.name);
    o.receiveShadow = true;
  });
  surfaces.get("Mat_Glass_Cyan")?.dispose();
  // 移动车辆的车窗使用较深的颜色，避免透过驾驶室看到背景。
  if (truckGlass instanceof T.Mesh) truckGlass.material = new T.MeshStandardMaterial({ color: 0x184566 });
  function setDay(day: boolean): void {
    guide.traverse((node: T.Object3D): void => {
      if (node instanceof T.Mesh && node.material instanceof T.MeshBasicMaterial) {
        node.material.color.setHex(day ? 0x0082a0 : 0x55f5ff);
      }
    });
    surfaces.get("Mat_Floor_Dark")?.color.setHex(day ? 0xb2c5d3 : 0x104951);
    surfaces.get("Mat_Road")?.color.setHex(day ? 0x687c91 : 0x122b42);
    glass.opacity = day ? 0.15 : 0.105;
  }
  const owner = new Map<T.Object3D, SiteId>();
  const pickable: T.Mesh[] = [];
  const members = new Map<SiteId, T.Mesh[]>();
  const anchors = new Map<SiteId, T.Object3D>();
  for (const id of siteIds) {
    const group = equipment[id];
    const anchor = new T.Object3D();
    anchor.position.set(...sites[id].anchor);
    anchors.set(id, anchor);
    group.add(anchor);
    const meshes: T.Mesh[] = [];
    group.traverse((object: T.Object3D): void => {
      if (!(object instanceof T.Mesh) || object.material === glass) return;
      owner.set(object, id);
      pickable.push(object);
      meshes.push(object);
    });
    members.set(id, meshes);
  }
  const packages = cargo.children.filter((o: T.Object3D): o is T.Mesh => o instanceof T.Mesh);
  pickable.push(...packages);

  let previousTime = 0;
  let rotation = 0;
  function update(pose: Pose, seconds: number): void {
    const start = equipment.agv.position;
    if (seconds === 0) rotation = 0;
    else if (previousTime > 0) rotation -= Math.hypot(pose.x - start.x, pose.z - start.z) / 0.137;
    previousTime = seconds;
    for (const wheel of wheels) wheel.rotation.z = rotation;
    equipment.agv.position.set(pose.x, 0, pose.z);
    equipment.agv.rotation.y = pose.yaw;
    lift.position.y = pose.lift;
    cargo.position.set(pose.cargoX, pose.cargoY, pose.cargoZ);
    incoming.visible = pose.incomingX !== null;
    if (pose.incomingX !== null) incoming.position.set(pose.incomingX, beltHeight, pickup.z);
    cargo.rotation.y = pose.onboard ? pose.yaw + Math.PI / 2 : pose.cargoX > 0 ? Math.PI : 0;
    for (const item of packages) owner.set(item, pose.onboard ? "agv" : pose.cargoX < 0 ? "belt" : "rack");
    arms.forEach((arm: T.Group, i: number): void => { arm.rotation.y = Math.sin(seconds * 1.6 + i * 1.15) * 0.36; });
    if (movingTruck) movingTruck.position.z = ((seconds * 3.7 + 37) % 65) - 32;
  }
  return { root, guide, owner, pickable, members, anchors, update, setDay, dispose: (): void => disposeWarehouse(root) };
}
