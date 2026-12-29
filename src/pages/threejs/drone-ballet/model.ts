import type { Context, Model, Target, Point } from "@/shared/threejs/lab/types";
import { buildStage, type Parameters, type Stage } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export function createModel(ctx: Context): Model {
  return buildStage(ctx, source, {
    params(s: Parameters): void { s.offset = 0; },
    targets: (_stage: Stage, point: () => Point): Target[] => [{
      name: "追踪单灯", at: point, radius: 2.98, view: 3,
      note: "光圈标记当前无人机，尾迹记录它在相邻队形之间的飞行路径。点选其他灯光即可切换跟踪。",
    }],
  });
}
