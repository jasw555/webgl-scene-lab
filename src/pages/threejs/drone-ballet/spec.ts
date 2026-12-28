import type { Context, Model, SceneSpec, Target, Point } from "@/shared/threejs/lab/types";
import { buildStage, type Parameters, type Stage } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export const spec: SceneSpec = {
  title: "无人机光影秀", english: "DRONE BALLET",
  views: ["江畔", "侧幕", "穹顶", "单灯", "远景"],
  controls: [
    { key: "glow", label: "亮度", initial: 82, unit: "%" },
    { key: "follow", label: "航迹", initial: 0, options: ["隐藏", "显示"] },
  ],
  timeline: { min: 0, max: 40, rate: 1, unit: "s",
    cues: [[0, "蓝鲸出水"], [10, "蝶翼绽放"], [20, "星环漫游"], [30, "无限交织"]] },
  minDistance: .5, lens: [.86, .48, 0],
  create(ctx: Context): Model {
    return buildStage(ctx, source, {
      params(s: Parameters): void { s.offset = 0; },
      targets: (_stage: Stage, point: () => Point): Target[] => [{
        name: "追踪单灯", at: point, radius: 2.98, view: 3,
        note: "光圈标记当前无人机，尾迹记录它在相邻队形之间的飞行路径。点选其他灯光即可切换跟踪。",
      }],
    });
  },
};
