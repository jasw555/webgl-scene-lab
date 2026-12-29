import { Vector3, type Camera, type Object3D } from "three";
import { createAnchorProjector } from "@/shared/threejs/effects/projectAnchor";
import { positionLeader } from "@/shared/utils/leader";
import { towers } from "./plan";
import type { BuildingState } from "./state";

export interface Overlays {
  labels: HTMLDivElement;
  popup: HTMLDivElement;
  leader: SVGLineElement;
}

export function createOverlays(camera: Camera, ui: Overlays): (
  state: BuildingState, anchors: Object3D[], width: number, height: number,
) => void {
  const relative = new Vector3();
  const project = createAnchorProjector();
  const { popup, labels, leader } = ui;
  return (state: BuildingState, anchors: Object3D[], width: number, height: number): void => {
    const narrow = width < 660;
    const active = state.mode === "stack" ? state.level - 1 : state.room;
    const { w: footprint, d: depth, r: radius } = towers[state.tower];
    const matrix = camera.matrixWorld.elements;
    const halfWidth = Math.abs(matrix[0]) * (footprint / 2 - radius) + Math.abs(matrix[2]) * (depth / 2 - radius) + radius;
    let lastY = -Infinity;
    if (state.labels) {
      for (let i = 0; i < labels.children.length; i++) {
        const button = labels.children.item(i);
        if (!(button instanceof HTMLElement)) continue;
        const index = Number(button.dataset.index);
        const p = project(anchors[index], camera, width, height);
        let x = p.x;
        let y = p.y;
        if (state.mode === "stack") {
          // 投影圆角楼板在相机右轴上的半宽，旋转或缩放时标签仍贴在轮廓外。
          anchors[index].getWorldPosition(relative).applyMatrix4(camera.matrixWorldInverse);
          const span = halfWidth * height * camera.projectionMatrix.elements[5] / (2 * Math.max(.1, -relative.z));
          x -= span + (narrow ? 27 : 38);
          y += 13;
        } else {
          y -= state.mode === "campus" ? (narrow ? 29 : 34) : 15;
        }
        const half = button.offsetWidth / 2;
        x = Math.max(half + 6, Math.min(width - half - 6, x));
        const collision = state.mode === "stack" && y - lastY < 29 && index !== active;
        const visible = p.visible && !collision && y > (narrow ? 49 : 59) && y < height - 75 && (!state.popup || active !== index);
        if (visible) lastY = y;
        if (state.mode === "campus") {
          // 贴近标题栏时缩短引线，锚点继续落在原楼栋上。
          const top = height < 420 ? 58 : narrow ? 64 : 0;
          const drop = Math.max(0, top + (narrow ? 30 : 34) - y);
          y += drop;
          button.style.setProperty("--drop", `${drop}px`);
          button.style.setProperty("--marker-left", `${x - half}px`);
        }
        button.style.visibility = visible ? "visible" : "hidden";
        button.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`;
      }
    }
    if (active === null || !state.popup) {
      leader.style.visibility = "hidden";
      return;
    }
    const p = project(anchors[active], camera, width, height);
    popup.style.visibility = p.visible ? "visible" : "hidden";
    const w = popup.offsetWidth;
    const h = popup.offsetHeight;
    const offset = Math.min(state.mode === "stack" ? 258 : 215, width * .248);
    const left = p.x + offset + w < width - 70 ? p.x + offset : p.x - offset - w;
    const x = narrow ? (width - w) / 2 : Math.min(width - w - 13, Math.max(13, left));
    const bottom = height - h - (narrow ? 88 : 96);
    const y = Math.max(69, Math.min(bottom, narrow ? p.y + 60 : p.y - h / 2));
    popup.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
    positionLeader(leader, p.visible && !narrow, p.x, p.y, x > p.x ? x : x + w, y + h * .5);
  };
}
