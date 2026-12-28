import * as T from "three";
import { createPartHighlight } from "../../../shared/threejs/effects/partHighlight.ts";
import { LENGTH, PANEL_Y, panels, TILT, WIDTH, type Panel } from "./mission.ts";
import type { Subject } from "./state.ts";

export interface Targets {
  pickable: T.Mesh[];
  owner: Map<T.Object3D, Subject>;
  anchors: Map<Subject, T.Object3D>;
  mark(selected: Subject | null, hovered: Subject | null): void;
  dispose(): void;
}

function panelFrame(): T.Mesh<T.ShapeGeometry, T.MeshBasicMaterial> {
  const frame = new T.Shape();
  const w = WIDTH / 2, h = LENGTH / 2;
  frame.moveTo(-w - .025, -h - .025);
  frame.lineTo(w + .025, -h - .025);
  frame.lineTo(w + .025, h + .025);
  frame.lineTo(-w - .025, h + .025);
  const cut = new T.Path();
  cut.moveTo(-w + .03, -h + .03);
  cut.lineTo(-w + .03, h - .03);
  cut.lineTo(w - .03, h - .03);
  cut.lineTo(w - .03, -h + .03);
  frame.holes.push(cut);
  const rim = new T.Mesh(new T.ShapeGeometry(frame), new T.MeshBasicMaterial({
    side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  rim.rotation.x = TILT - Math.PI / 2;
  rim.visible = false;
  return rim;
}

export function createTargets(scene: T.Scene, drone: T.Group): Targets {
  const owner = new Map<T.Object3D, Subject>();
  const anchors = new Map<Subject, T.Object3D>([["aircraft", drone]]);
  // 单独拾取航线内的倾斜板，避免遍历场外实例，不参与绘制。
  const glass = new T.BoxGeometry(WIDTH + .025, .08, LENGTH + .025);
  const proxy = new T.MeshBasicMaterial();
  const pickable: T.Mesh[] = panels.map((p: Panel): T.Mesh => {
    const mesh = new T.Mesh(glass, proxy);
    mesh.rotation.x = TILT;
    mesh.position.set(p.x, PANEL_Y - .04, p.z);
    mesh.updateMatrixWorld();
    owner.set(mesh, p.index);
    anchors.set(p.index, mesh);
    return mesh;
  });
  const parts: T.Mesh[] = [];
  drone.traverse((part: T.Object3D): void => {
    if (!(part instanceof T.Mesh) || part.material instanceof T.MeshBasicMaterial) return;
    pickable.push(part);
    // 仅高亮外壳，保留碳纤维机臂、脚架和传感器的材质层次。
    if (part.material.vertexColors) parts.push(part);
    owner.set(part, "aircraft");
  });

  if (!parts.length) parts.push(...pickable.slice(panels.length));
  const selection = panelFrame(), hover = panelFrame();
  selection.material.color.setHex(0x52ffe8);
  hover.material.color.setHex(0xffea91);
  scene.add(selection, hover);
  const highlight = createPartHighlight();
  function show(rim: T.Mesh, id: Subject | null): void {
    rim.visible = typeof id === "number";
    if (typeof id === "number") rim.position.set(panels[id].x, PANEL_Y + .014, panels[id].z);
  }
  function mark(selected: Subject | null, hovered: Subject | null): void {
    show(selection, selected);
    show(hover, hovered === selected ? null : hovered);
    if (selected === "aircraft" || hovered === "aircraft") {
      highlight.set(parts, selected === "aircraft" ? "selected" : "hover");
    } else highlight.clear();
  }

  function dispose(): void {
    highlight.dispose();
    for (const frame of [selection, hover]) {
      scene.remove(frame);
      frame.geometry.dispose();
      frame.material.dispose();
    }
    glass.dispose();
    proxy.dispose();
  }
  return { pickable, owner, anchors, mark, dispose };
}
