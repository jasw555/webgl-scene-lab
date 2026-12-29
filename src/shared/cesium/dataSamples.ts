export interface SamplePoint {
  id: string;
  longitude: number;
  latitude: number;
  value: number;
}

/**
 * 确定性的合成点位，只表达空间分布与模拟指标，重复进入示例不会随机改变数据。
 * 非聚合模式用无理数步进覆盖矩形；聚合模式在六个中心附近按 sqrt(u) 均匀取圆盘面积。
 * 上限对应界面的 30000 点，避免误传数据造成主线程构建过量实体。
 */
export function createSamplePoints(count: number, clustered: boolean): SamplePoint[] {
  if (!Number.isInteger(count) || count < 1 || count > 30_000) throw new RangeError("点数应为 1–30000 的整数");
  return Array.from({ length: count }, (_: unknown, index: number): SamplePoint => {
    const u = ((index + 1) * 0.61803398875) % 1;
    const v = ((index + 1) * 0.75487766625) % 1;
    const group = index % 6;
    const angle = index * 2.3999632297;
    const radius = 0.065 * Math.sqrt(u);
    return {
      id: `sample-${index}`,
      longitude: clustered ? 113.9 + (group % 3) * 0.22 + Math.cos(angle) * radius : 109 + u * 6,
      latitude: clustered ? 30.4 + Math.floor(group / 3) * 0.22 + Math.sin(angle) * radius : 27 + v * 5,
      value: Math.round(100 * Math.exp(-((u - 0.65) ** 2 + (v - 0.45) ** 2) / 0.16)),
    };
  });
}
