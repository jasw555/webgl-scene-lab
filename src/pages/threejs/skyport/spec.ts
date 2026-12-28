import type { Context, Model, SceneSpec, Target } from "@/shared/threejs/lab/types";
import { buildStage, follow, nodes, type Stage, type Parameters } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export const spec: SceneSpec = {
  title: "国际机场", english: "INTERNATIONAL AIRPORT",
  views: ["起降跟拍", "航站全景", "机坪保障", "塔台", "机翼"],
  controls: [
    { key: "inbound", label: "航班", initial: 0, options: ["起飞", "降落"] },
    { key: "trail", label: "航迹", initial: 0, options: ["隐藏", "显示"] },
    { key: "night", label: "光照", initial: 0, options: ["日间", "夜间"] },
    { key: "gate", label: "机位", initial: 8, min: 1, max: 12 },
  ],
  start: 34, timeline: { min: 0, max: 54, rate: 1, unit: "s",
    cues: [[6, "初段"], [24, "进近 / 加速"], [34, "爬升 / 滑跑"], [49, "末段"]] },
  near: .1, far: 7000, minDistance: 2, lens: [.9, .2, .72],
  timeFor: (key: string, value: number): number | undefined => key === "inbound" ? (value ? 19 : 24) : undefined,
  onControlView: (key: string, view: number): number => key === "gate" ? 2 : key === "inbound" ? 0 : view,
  create(ctx: Context): Model {
    return buildStage(ctx, source, {
      params(s: Parameters): void { s.offset = 0; },
      targets(stage: Stage): Target[] {
        const jet = nodes(stage, "jet");
        return [
          { name: "客运航班", note: "切换起飞与降落，跟随客机观察抬轮、爬升和拉平接地时的姿态变化。",
            at: follow(jet[0], 3), objects: jet, radius: 72, view: 0 },
          { name: "塔台", note: "从塔台沿跑道跟踪航班。镜头根据飞机距离改变视场角。", at: [-231, 34, -184],
            box: [15, 70, 15], radius: 117, view: 3 },
          { name: "停机坪", note: "各机位的地勤车辆分时作业。调节机位编号可切换到对应廊桥。",
            at: [104, 6, -245], box: [49, 15, 58], radius: 88, view: 2, set: { gate: 8 } },
          { name: "航站楼", note: "候机厅沿机坪展开。切换夜间可查看廊桥、机坪和跑道的灯光。",
            at: [0, 15, -320], box: [580, 32, 76], radius: 513, view: 1 },
        ];
      },
    });
  },
};
