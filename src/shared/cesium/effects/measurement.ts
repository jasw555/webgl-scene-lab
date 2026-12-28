import { Cartesian3, type Viewer } from "cesium";
import { attachSketchInput, createSketch, focus } from "./sketch";
import type { ExampleSession, Reporter } from "../types";

/** 测量的布点、撤销与会话清理相同，业务入口分别计算长度与面积。 */
export function measure(viewer: Viewer, report: Reporter, kind: "line" | "polygon", hint: string,
  result: (points: Cartesian3[]) => string): ExampleSession {
  focus(viewer, 105_000);
  const sketch = createSketch(viewer, (): "line" | "polygon" => kind);
  const update = (): void => report(`${sketch.complete ? "测量完成" : "测量中"} · ${result(sketch.points)}`);
  const finish = (): void => {
    if (sketch.points.length < (kind === "polygon" ? 3 : 2)) { report(hint); return; }
    sketch.complete = true;
    sketch.preview = undefined;
    sketch.refresh();
    update();
  };
  const handler = attachSketchInput(viewer, sketch, (position: Cartesian3): void => {
    if (sketch.complete) { report("测量已结束。点击“新一轮测量”重新选点。"); return; }
    const previous = sketch.points.at(-1);
    if (previous && Cartesian3.distance(previous, position) < 0.1) return;
    sketch.points.push(position);
    sketch.preview = undefined;
    sketch.refresh();
    update();
  }, finish);
  const clear = (): void => { sketch.clear(); report(hint); };
  report(hint);
  return {
    actions: [
      { label: "完成测量", run: finish },
      { label: "撤销上一点", run: (): void => { sketch.points.pop(); sketch.complete = false; sketch.preview = undefined; sketch.refresh(); update(); } },
      { label: "新一轮测量", run: clear },
      { label: "清除", run: clear },
    ],
    dispose: (): void => {
      if (!handler.isDestroyed()) handler.destroy();
      sketch.dispose();
    },
  };
}
