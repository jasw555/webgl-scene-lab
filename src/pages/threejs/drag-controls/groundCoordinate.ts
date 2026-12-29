export function groundCoordinate(value: number, snap: boolean): number {
  // 先以半米为步长四舍五入，再限制到中心范围 ±4，保证宽 0.9 的盒体不会越出 10 米地面。
  return Math.max(-4, Math.min(4, snap ? Math.round(value * 2) / 2 : value));
}
