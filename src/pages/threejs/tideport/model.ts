import type { Context, Model, Target } from "@/shared/threejs/lab/types";
import { buildStage, follow, nodes, type Parameters, type Stage } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export function createModel(ctx: Context): Model {
  return buildStage(ctx, source, {
    params(s: Parameters): void { s.zone = -1; },
    targets(stage: Stage): Target[] {
      const cargo = nodes(stage, "cargo"), truck = nodes(stage, "truck"), tug = nodes(stage, "tug");
      return [
        { name: "集装箱 TC 9018", note: "岸桥从舱面提箱，转交无人车。车辆驶入堆场后，场桥接箱并落位。",
          at: follow(cargo[0], 1.4), objects: cargo, radius: 31, set: { crane: 1 }, view: 2 },
        { name: "无人运输车", note: "在岸桥下对位接箱，沿弯道驶向场桥。拖动时间轴可以回看交接。",
          at: follow(truck[0], 1.4), objects: truck, radius: 32, view: 3 },
        { name: "岸桥机组", note: "三台岸桥错峰作业。选择岸桥编号可分别跟随吊具横移、起升与落箱。",
          at: [0, 32, 9], objects: nodes(stage, "quay"), radius: 138, view: 1 },
        { name: "集装箱船", note: "甲板沿泊位展开，橙色货箱从船舱运至后方堆场。", at: [16, 16, 26],
          objects: nodes(stage, "vessel"), radius: 228, view: 1 },
        { name: "轨道场桥", note: "场桥起吊后横移，将集装箱放入目标箱位。", at: [92, 16, -93],
          objects: nodes(stage, "rails"), radius: 89, view: 4 },
        { name: "堆场箱区", note: "开启占用热区后，橙红色标出较密集的箱区。", at: [65, 14, -95],
          objects: nodes(stage, "stacks"), radius: 210, view: 4, set: { heat: 1 } },
        { name: "港作拖轮", note: "拖轮沿港池巡弋，螺旋桨尾流随航向变化。", at: follow(tug[0], 3), objects: tug, radius: 53 },
      ];
    },
  });
}
