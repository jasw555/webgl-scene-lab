// 虚构示范线的工序节点。每个标段四跨，每跨三个里程碑，工期和进度均不对应真实在建线路。
export const sections = ["西园段", "云津站", "跨河段", "东堤段", "临港站"];
export const phases = ["立墩", "架梁", "铺轨"];
export const modes = ["实际", "计划", "对比"] as const;
export type Display = typeof modes[number];
export const spanCount = 4;
export const spanLength = 40;
export const endDay = 108;

export interface Milestone {
  plan: number;
  actual: number;
}

export function deadline(section: number, span: number, phase: number): Milestone {
  const plan = 1 + section * 16 + span * 3 + phase * 16;
  const delays = [0, 4, 11, 5, -2];
  return { plan, actual: plan + delays[section] };
}

export function progress(section: number, day: number): Milestone[] {
  return phases.map((_: string, phase: number): Milestone => {
    const result = { plan: 0, actual: 0 };
    for (let span = 0; span < spanCount; span++) {
      const node = deadline(section, span, phase);
      if (day >= node.plan) result.plan++;
      if (day >= node.actual) result.actual++;
    }
    return result;
  });
}

export function totals(section: number, day: number): Milestone {
  return progress(section, day).reduce((sum: Milestone, stage: Milestone): Milestone =>
    ({ plan: sum.plan + stage.plan, actual: sum.actual + stage.actual }), { plan: 0, actual: 0 });
}

export function sectionX(section: number): number {
  return (section - (sections.length - 1) / 2) * spanLength * spanCount;
}

export function routeY(x: number): number { return 35 * Math.sin(x / 116); }
