import type { Context, Model, Point, SceneSpec, Target } from "@/shared/threejs/lab/types";
import { buildStage, follow, nodes, type Stage } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export const spec: SceneSpec = {
  title: "跨海大桥", english: "SEA CROSSING",
  views: ["跨海全景", "桥塔", "车行", "索力", "振型"],
  controls: [
    { key: "traffic", label: "车流", initial: 84, max: 120, unit: "辆" },
    { key: "wind", label: "风速", initial: 16, max: 45, unit: "m/s" },
    { key: "mode", label: "振型", initial: 0, options: ["一阶", "二阶", "三阶"] },
    { key: "measure", label: "测点", initial: 0, min: -54, max: 54, step: 9 },
    { key: "night", label: "光照", initial: 0, options: ["日间", "夜间"] },
  ],
  start: 12, near: .088, far: 1880, minDistance: 1.2, lens: [1, .24, .88],
  onControlView: (key: string, view: number): number => key === "mode" ? 4 : key === "measure" ? 3 : view,
  create(ctx: Context): Model {
    return buildStage(ctx, source, {
      targets(stage: Stage, point: () => Point): Target[] {
        const vessel = nodes(stage, "vessel");
        return [
          { name: "主桥塔", note: "主缆跨过塔顶索鞍，连接两侧锚碇。切换索力视角可查看沿跨颜色变化。",
            at: [58, 18, 0], objects: nodes(stage, "tower"), radius: 57, view: 1 },
          { name: "加劲梁", note: "振型视角放大了风载与车辆引起的形变。改变振型可以观察波节位置。",
            at: [0, 7.24, 0], objects: nodes(stage, "deck"), radius: 113, view: 4 },
          { name: "主缆与吊索", note: "车辆经由桥面和吊索向主缆传递载荷。调节车流和风速查看受力着色，滑动测点沿主缆定位。",
            at: point, objects: nodes(stage, "cables"), radius: 41, view: 3 },
          { name: "通航船舶", note: "船舶在主跨下通过，沿航向留下尾流。", at: follow(vessel[0], 1.5),
            objects: vessel, radius: 23, view: 0 },
          { name: "对岸桥塔", note: "吊索将桥面荷载传递至主缆，两座桥塔把竖向荷载传给基础。",
            at: [-58, 18, 0], objects: nodes(stage, "opposite"), radius: 57, view: 1 },
        ];
      },
    });
  },
};
