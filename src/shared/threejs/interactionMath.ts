/**
 * 旋转只累计启用期间的帧增量，暂停时保留当前朝向；调速只影响之后的增量。
 * 长帧最多推进 0.1 秒，避免后台恢复后跳角；按一周取模限制长时间运行的数值规模。
 */
export function advanceRotation(angle: number, delta: number, speed: number, enabled: boolean): number {
  if (!enabled || delta <= 0) return angle;
  const turn = Math.PI * 2;
  return ((angle + Math.min(delta, 0.1) * speed) % turn + turn) % turn;
}
