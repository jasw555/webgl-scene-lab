export interface ThematicCell {
  id: string;
  west: number;
  south: number;
  score: number;
}

/** 构造 6×5 个网格分区及固定 score，以便对比阈值调整前后的分类结果。 */
export function createThematicCells(): ThematicCell[] {
  return Array.from({ length: 30 }, (_: unknown, index: number): ThematicCell => ({
    id: `region-${index + 1}`, west: 110 + (index % 6) * 0.65, south: 28 + Math.floor(index / 6) * 0.55,
    score: 10 + ((index * 29 + 17) % 91),
  }));
}

/** 低于一半阈值为低值，达到阈值为高值，其余为中值。 */
export function classifySampleValue(value: number, threshold: number): 0 | 1 | 2 {
  return value >= threshold ? 2 : value < threshold / 2 ? 0 : 1;
}

/** GeoJSON 属性来自未知输入；缺失、非数值或非有限数均跳过，不伪装成有效的 0 分。 */
export function readSampleScore(properties: unknown): number | undefined {
  if (typeof properties !== "object" || properties === null || !("score" in properties)) return undefined;
  return typeof properties.score === "number" && Number.isFinite(properties.score) ? properties.score : undefined;
}
