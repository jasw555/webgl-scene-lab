import * as T from "three";
import { createPartHighlight } from "../../../shared/threejs/effects/partHighlight.ts";
import type { PickTargets } from "../../../shared/threejs/effects/meshPicking.ts";
import { face, gpuPosition, position, slotY } from "./model.ts";
import { selection, type State, type Target } from "./state.ts";

export interface DeviceTargets extends PickTargets<Target> {
  anchor: T.Object3D;
  update(s: State, opening: number, hover: Target | null): void;
  dispose(): void;
}

// 机房和电路板由实例批次绘制。按设备的真实尺寸划出独立拾取范围，避免整批实例一起变色。
export function createTargets(scene: T.Scene): DeviceTargets {
  const cube = new T.BoxGeometry();
  const edges = new T.EdgesGeometry(cube);
  const glass = new T.MeshStandardMaterial({ transparent: true, opacity: .19, depthWrite: false, color: 0xadefff });
  const line = new T.LineBasicMaterial({ color: 0xb9ff53, transparent: true, opacity: .95, depthWrite: false });
  const boxes = Array.from({ length: 32 }, (): T.Mesh => {
    const mesh = new T.Mesh(cube, glass);
    const edge = new T.LineSegments(edges, line);
    mesh.add(edge);
    scene.add(mesh);
    mesh.visible = false;
    return mesh;
  });
  const mark = createPartHighlight();
  const owner = new Map<T.Mesh, Target>();
  const pickable: T.Mesh[] = [];
  const anchor = new T.Object3D();
  let signature = "";

  function update(s: State, k: number, hover: Target | null): void {
    const active = selection(s);
    const key = [s.view, s.rack, active.kind, active.index, s.popup, k, hover?.kind, hover?.index].join("/");
    if (key === signature) return;
    signature = key;
    mark.clear();
    for (const item of pickable) item.visible = false;
    owner.clear();
    pickable.length = 0;

    const highlighted: T.Mesh[] = [];
    const hovered: T.Mesh[] = [];
    function add(index: number, center: T.Vector3Tuple, size: T.Vector3Tuple, at?: T.Vector3Tuple, kind = active.kind): void {
      const mesh = boxes[pickable.length];
      const selected = active.kind === kind && active.index === index;
      const over = hover?.kind === kind && hover.index === index;
      mesh.scale.set(...size);
      mesh.position.set(...center);
      mesh.updateMatrixWorld(true);
      mesh.visible = over || (selected && (s.popup || kind === "slot" || kind === "gpu"));
      if (selected) anchor.position.set(...(at ?? center));
      if (over) hovered.push(mesh);
      if (selected && s.popup) highlighted.push(mesh);
      owner.set(mesh, { kind, index });
      pickable.push(mesh);
    }

    if (active.kind === "rack") {
      for (let i = 0; i < 32; i++) {
        const [x, , z] = position(i);
        add(i, [x, 2.09, z], [1.72, 4.18, 1.76], [x, s.aisle ? 2 : 4.7, s.aisle ? z + face(i) * .91 : z]);
      }
    } else if (active.kind === "slot") {
      const [x, , z] = position(s.rack);
      for (let i = 0; i < 10; i++) add(i, [x, slotY(i), z + face(s.rack) * .872], [1.42, .321, .077]);
      // 机柜近景两侧仍有相邻设备入画，点它们切换机柜，不选中当前柜的同层托盘。
      const rowStart = Math.floor(s.rack / 8) * 8;
      for (let i = rowStart; i < rowStart + 8; i++) {
        if (i !== s.rack) add(i, [position(i)[0], 2.02, z], [1.72, 4.04, 1.72], undefined, "rack");
      }
    } else if (active.kind === "gpu") {
      for (let i = 0; i < 8; i++) {
        const [x, y, z] = gpuPosition(i);
        add(i, [x, .84, z + k * 1.89], [2.12, .72, 2.12], [x, y + .14, z + k * 1.89]);
      }
    } else if (active.kind === "lid") {
      add(0, [0, 2.48 + k * 9.3, -k * 5.42], [13.36, .35, 9.22]);
    } else {
      const y = k * 1.29;
      if (k < .993) add(3, [0, 1.87 + k * 10.7, -k * 3.79], [8.15, 1.15, 8.15]);
      if (k >= .5) {
        add(0, [0, 1.13 + y, 0], [4.37, .26, 4.37]);
        for (const d of [-1, 1]) {
          add(1, [0, 1.03 + y, d * 2.98], [4.35, .36, 1.08]);
          add(1, [d * 2.98, 1.03 + y, 0], [1.08, .36, 4.35]);
        }
        add(2, [0, .65 + y, 0], [7.97, .35, 7.97], [2.95, .88 + y, 3.45]);
      }
    }
    if (highlighted.length) mark.set(highlighted, "selected");
    else if (hovered.length) mark.set(hovered, "hover");
  }
  return { anchor, pickable, owner, update, dispose: mark.dispose };
}
