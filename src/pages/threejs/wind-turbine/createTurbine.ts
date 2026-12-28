import * as T from "three";
import { createExplodedView, type ExplodedViewPart, type ExplodedView } from "../../../shared/threejs/effects/explodedView.ts";
import { batchMeshes, Geometry } from "./geometry.ts";
import { createRotor } from "./rotor.ts";
import { createCasing, createTower } from "./housing.ts";
import { createDrivetrain } from "./drivetrain.ts";
import { parts, partIds, type PartId } from "./parts.ts";

export interface Turbine {
  root: T.Group;
  rotor: T.Group;
  gearRotor: T.Group;
  view: ExplodedView;
  pickable: T.Mesh[];
  owner: Map<T.Object3D, PartId>;
  meshes: Map<PartId, T.Mesh[]>;
  anchors: Map<PartId, T.Object3D>;
  show(shell: boolean, wire: boolean, isolate: PartId | null): void;
  dispose(): void;
}

export function createTurbine(): Turbine {
  const tools = new Geometry();
  const root = new T.Group();
  const casing = createCasing(tools);
  const yaw = createTower(tools);
  const { rotor, hub, bearings, blades } = createRotor(tools);
  const offsets: ExplodedViewPart[] = [
    { object: casing, offset: new T.Vector3(0, 2.3, 0) },
    { object: rotor, offset: new T.Vector3(-0.9, 0, 0) },
  ];
  const { groups, gearRotor } = createDrivetrain(tools, offsets);
  root.add(casing, yaw, rotor, ...Object.values(groups));
  batchMeshes(root);
  const view = createExplodedView(offsets);

  // 轮毂与轴承同转，但独立拾取。透明机壳和叶片不遮挡内部零件。
  const nodes = { ...groups, rotor: hub, yaw, pitch: bearings[0] };
  const pickable: T.Mesh[] = [];
  const owner = new Map<T.Object3D, PartId>();
  const meshes = new Map<PartId, T.Mesh[]>();
  const anchors = new Map<PartId, T.Object3D>();
  for (const id of partIds) {
    const anchor = new T.Object3D();
    anchor.position.set(...parts[id].anchor);
    nodes[id].add(anchor);
    anchors.set(id, anchor);
    const members: T.Mesh[] = [];
    const subtrees = id === "pitch" ? bearings : [nodes[id]];
    for (const group of subtrees) {
      group.traverse((node: T.Object3D): void => {
        if (!(node instanceof T.Mesh)) return;
        if (node.material instanceof T.MeshStandardMaterial) members.push(node);
        else if (id !== "yaw" || !(node.material instanceof T.ShaderMaterial)) return;
        owner.set(node, id);
      });
    }
    meshes.set(id, members);
  }

  function show(shell: boolean, wire: boolean, isolate: PartId | null): void {
    casing.visible = shell && !isolate;
    for (const id of partIds) nodes[id].visible = !isolate || isolate === id;
    for (const bearing of bearings) bearing.visible = !isolate || isolate === "pitch";
    for (const blade of blades) blade.visible = !isolate;
    tools.palette.uWire.value = Number(wire);
    for (const material of Object.values(tools.palette.materials)) material.wireframe = wire;
    pickable.length = 0;
    root.traverseVisible((o: T.Object3D): void => {
      if (o instanceof T.Mesh && owner.has(o)) pickable.push(o);
    });
  }
  show(true, false, null);

  function dispose(): void {
    const geometries = new Set<T.BufferGeometry>();
    const materials = new Set<T.Material>();
    root.traverse((o: T.Object3D): void => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (!(o instanceof T.Mesh || o instanceof T.Line)) return;
      geometries.add(o.geometry);
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) materials.add(mat);
    });
    for (const geo of geometries) geo.dispose();
    for (const mat of materials) mat.dispose();
  }
  return { root, rotor, gearRotor, view, pickable, owner, meshes, anchors, show, dispose };
}
