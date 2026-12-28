import type { Object3D } from "three";
import { cuts } from "./column.js";
import type { Context, Model, SceneSpec, Target, Pose } from "@/shared/threejs/lab/types";
import { buildStage, nodes, type Stage } from "@/shared/threejs/lab/stage";
import * as source from "./scene.js";

export const spec: SceneSpec = {
  title: "原油分馏塔", english: "FRACTIONATION",
  views: ["装置", "塔顶", "塔盘", "管路", "进料"],
  controls: [
    { key: "feed", label: "原油", initial: 1, options: ["轻质", "中质", "重质"] },
    { key: "ratePct", label: "进料", initial: 100, min: 30, max: 150, unit: "%" },
    { key: "casing", label: "塔身", initial: 0, options: ["剖开", "合拢"] },
    { key: "bubbles", label: "气泡", initial: 1, options: ["隐藏", "显示"] },
    { key: "stream", label: "流向", initial: 1, options: ["隐藏", "显示"] },
  ],
  defaults: { cut: 2 }, minDistance: .5, lens: [.84, .31, 1.1],
  create(ctx: Context): Model {
    return buildStage(ctx, source, {
      targets: (stage: Stage): Target[] => nodes(stage, "pipes").map((pipe: Object3D, i: number): Target => {
        const [name, , height] = cuts[i];
        return {
          name, note: [
            "轻组分随蒸气上升至塔顶，从最高处的管线引出。",
            "汽油馏分在塔上部引出。切换轻质原油可以看到这一支路流量上升。",
            "煤油馏分从上部塔盘抽出。气泡穿过液层，使气液两相充分接触。",
            "柴油馏分在中下段抽出。调节进料速度可观察支路流速的变化。",
            "沸点较高的重质组分集中在塔下部，沿侧线送往下游。",
            "未汽化的残余油向塔底汇集。切换重质原油可观察底部管路的变化。",
          ][i],
          at: [1.85, height, .63], objects: [pipe], box: [4.8, 1.86, 3.4], radius: 8.74,
          view: 2, set: { cut: i, casing: 0, stream: 1 },
          pose: (): Pose => [0, height, .43, -.28, .12, 8.74, 36],
        };
      }),
    });
  },
};
