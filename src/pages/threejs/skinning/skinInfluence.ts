/** 相邻骨骼线性混合，端点也保持合法索引与单位权重。 */
export function skinInfluence(height: number, segments: number = 4): { indices: number[]; weights: number[] } {
  // 最顶端仍用最后一段的两根骨骼（权重 0、1），避免产生不存在的 segments+1 索引。
  const position = Math.min(segments, Math.max(0, height));
  const lower = Math.min(segments - 1, Math.floor(position));
  const blend = position - lower;
  return { indices: [lower, lower + 1, 0, 0], weights: [1 - blend, blend, 0, 0] };
}
