import type { Context, Model, SceneSpec, Target, Point } from "@/shared/threejs/lab/types";
import { buildStage, type Parameters } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export const spec: SceneSpec = {
  title: "塔式光热与熔盐储能", english: "SOLAR THERMAL",
  views: ["镜场总览", "定日镜", "吸热塔", "储热罐", "鸟瞰"],
  controls: [
    { key: "beams", label: "聚光", initial: 1, options: ["关闭", "开启"] },
    { key: "paths", label: "盐路", initial: 1, options: ["隐藏", "显示"] },
  ],
  start: 955, timeline: { min: 360, max: 1380, rate: 18, unit: "时刻",
    cues: [[430, "清晨"], [720, "正午"], [1055, "落日"], [1194, "夜间"]] },
  minDistance: 1, near: .045, far: 950, lens: [.96, .34, .81],
  create(ctx: Context): Model {
    const mirror = source.field.reduce((best: Point, p: Point): Point =>
      Math.hypot(p[0] - 17, p[2] - 10) < Math.hypot(best[0] - 17, best[2] - 10) ? p : best);
    return buildStage(ctx, source, {
      params(s: Parameters): void { s.hour = s.t; s.t /= 18; },
      targets: (): Target[] => [
        { name: "塔顶吸热器", note: "镜面随太阳方向转动，将反射光汇聚到塔顶。日落后聚光减弱，热盐罐继续供热。",
          at: [0, 18.1, 0], box: [3.4, 4.2, 3.4], radius: 11, view: 2 },
        { name: "吸热塔", note: "高塔支撑吸热器，输盐管道将镜场收集的热量送到地面。", at: [0, 8, 0],
          box: [2.4, 16, 2.4], radius: 33, view: 0 },
        { name: "定日镜阵列", note: "镜面法线随太阳与吸热器方向变化。拖动时刻，观察镜架姿态和反射光束的变化。",
          at: mirror, box: [7, 2.2, 7], radius: 9, view: 1 },
        { name: "热盐罐", note: "白天储存升温后的熔盐，日落后向换热回路释放热量。", at: [6.81, 2, 3.3],
          box: [4.8, 4.3, 4.8], radius: 14, view: 3, set: { paths: 1 } },
        { name: "冷盐罐", note: "换热后的熔盐回流至冷盐罐，等待下一次送往吸热塔。", at: [6.81, 2, -3.3],
          box: [4.8, 4.3, 4.8], radius: 14, view: 3, set: { paths: 1 } },
      ],
    });
  },
};
