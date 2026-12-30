import { ArcType, Cartesian3, Color, Entity, PolygonHierarchy, type Viewer } from "cesium";
import type { ExampleSession, Reporter } from "@/shared/cesium/types";
import { addVertex, attachSketchInput, coordinates, createSketch, focus, type SketchKind } from "@/shared/cesium/effects/sketch";
import { removeEntities } from "@/shared/cesium/effects/entities";

function addDrawing(viewer: Viewer, kind: SketchKind, positions: Cartesian3[]): Entity {
  if (kind === "point") return addVertex(viewer, positions[0], "标记点");
  if (kind === "line") return viewer.entities.add({ polyline: { positions, width: 3, material: Color.ORANGE, arcType: ArcType.GEODESIC } });
  return viewer.entities.add({
    polygon: { hierarchy: new PolygonHierarchy(positions), material: Color.ORANGE.withAlpha(0.35), height: 0 },
    polyline: { positions: [...positions, positions[0]], width: 2, material: Color.ORANGE, arcType: ArcType.GEODESIC },
  });
}

export function setup(viewer: Viewer, report: Reporter): ExampleSession {
  focus(viewer, 130_000);
  let mode: SketchKind = "point";
  const completed: Entity[] = [];
  const sketch = createSketch(viewer, (): SketchKind => mode);
  const modeName = (): string => ({ point: "点", line: "线", polygon: "面" })[mode];
  const hint = (): void => report(`当前绘制${modeName()}｜左键添加${mode === "point" ? "标记" : "顶点，右键完成"}；已完成 ${completed.length} 个图形。切换模式会清除未完成的草稿。`);
  const finish = (): void => {
    if (mode === "point") { hint(); return; }
    if (sketch.points.length < (mode === "polygon" ? 3 : 2)) { report(`绘制${modeName()}至少需要 ${mode === "polygon" ? 3 : 2} 个点。`); return; }
    completed.push(addDrawing(viewer, mode, [...sketch.points]));
    sketch.clear();
    hint();
  };
  const handler = attachSketchInput(viewer, sketch, (position: Cartesian3): void => {
    if (mode === "point") {
      completed.push(addDrawing(viewer, mode, [position]));
      report(`已添加标记点：${coordinates(position)}｜共 ${completed.length} 个图形。`);
    } else {
      sketch.points.push(position);
      sketch.preview = undefined;
      sketch.refresh();
      report(`正在绘制${modeName()}：${sketch.points.length} 个顶点；右键或点击“完成图形”。`);
    }
    viewer.scene.requestRender();
  }, finish);
  const setMode = (next: SketchKind): void => { mode = next; sketch.clear(); hint(); };
  hint();
  return {
    actions: [
      { label: "绘制点", pressed: (): boolean => mode === "point", run: (): void => setMode("point") },
      { label: "绘制线", pressed: (): boolean => mode === "line", run: (): void => setMode("line") },
      { label: "绘制面", pressed: (): boolean => mode === "polygon", run: (): void => setMode("polygon") },
      { label: "完成图形", run: finish },
      { label: "撤销", run: (): void => {
        if (sketch.points.length > 0) { sketch.points.pop(); sketch.preview = undefined; sketch.refresh(); }
        else { const entity = completed.pop(); if (entity) viewer.entities.remove(entity); }
        hint(); viewer.scene.requestRender();
      } },
      { label: "清除全部", run: (): void => { sketch.clear(); removeEntities(viewer, completed); hint(); } },
    ],
    dispose: (): void => {
      if (!handler.isDestroyed()) handler.destroy();
      sketch.dispose();
      removeEntities(viewer, completed);
    },
  };
}
