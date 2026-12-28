import { TextureLoader, SRGBColorSpace, type Texture } from "three";
import rock from "@/shared/threejs/assets/hydro-rock.webp?url";
import type { Context, Model, SceneSpec, Target, Pose } from "@/shared/threejs/lab/types";
import { buildStage, follow, nodes, type Stage } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export const spec: SceneSpec = {
  title: "智慧矿山", english: "STRATA MINE",
  views: ["山体剖面", "井口", "矿车跟拍", "通风网络", "围岩应力"],
  controls: [
    { key: "slice", label: "切面", initial: 10.1, min: -34, max: 42, step: .1, unit: "m" },
    { key: "angle", label: "倾角", initial: 0, min: -45, max: 45, unit: "°" },
    { key: "level", label: "矿层", initial: 1, options: ["上层", "中层", "下层"] },
    { key: "fan", label: "风量", initial: 73, min: 0, unit: "%" },
    { key: "load", label: "载荷", initial: 74, unit: "%" },
  ],
  start: 15, near: .04, far: 1750, minDistance: 1.6, lens: [1.03, .216, 1.32],
  onControlView(key: string, view: number): number {
    if (key === "slice" || key === "angle") return view === 4 ? 4 : 0;
    return key === "load" ? 4 : key === "fan" ? 3 : 2;
  },
  create(ctx: Context): Model {
    const loader = new TextureLoader();
    return buildStage(ctx, source, {
      texture(id: string): Texture {
        const url = id === "rock" ? rock : import.meta.env.BASE_URL + "textures/solar-patrol/solar-gravel-diff.webp";
        const map = loader.load(url, ctx.invalidate);
        map.colorSpace = SRGBColorSpace;
        return map;
      },
      targets(stage: Stage): Target[] {
        const train = nodes(stage, "train");
        return [
          { name: "矿车 07", note: "矿车沿选定中段往返，抵达卸料点后翻转车斗。切换矿层可跨层跟拍。",
            at: follow(train[0], 1.6), objects: train, radius: 23, view: 2 },
          { name: "井口设施", note: "井架和提升系统连接地表与三层作业巷道。", at: [35, 7, 8],
            objects: nodes(stage, "surface"), view: 1, radius: 82 },
          ...[-10, -26, -42].map((y: number, level: number): Target => ({
            name: ["上层巷道", "中层巷道", "下层巷道"][level],
            note: "切面沿巷道打开。调节倾角可以斜切岩层，切换围岩应力查看断面着色。",
            at: [0, y + 2, 9], box: [108, 14, 8], radius: 64, set: { level, slice: 10.1, angle: 0 }, view: 0,
            pose: (): Pose => [0, y + 2, 8, .13, .07, 67, 38],
          })),
          { name: "进风竖井", note: "青色管路向三个中段送风，橙色管路汇集回风。改变风量可调整流速。",
            at: [-42, -13, 8], box: [6, 51, 6], radius: 76, view: 3 },
        ];
      },
    });
  },
};
