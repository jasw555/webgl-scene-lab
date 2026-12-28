import type { Object3D, Vector3 } from "three";

export interface ExplodedViewPart {
  object: Object3D;
  offset: Vector3;
}

export interface ExplodedView {
  setProgress(progress: number): void;
  reset(): void;
}

/** 偏移量与初始位置都在父对象的局部坐标系内。每帧从初值计算，避免往返拆合时积累误差。 */
export function createExplodedView(parts: readonly ExplodedViewPart[]): ExplodedView {
  const snapshots = parts.map(({ object, offset }: ExplodedViewPart): ExplodedViewPart & { base: Vector3 } => ({
    object, base: object.position.clone(), offset: offset.clone(),
  }));
  const setProgress = (progress: number): void => {
    const amount = Number.isNaN(progress) ? 0 : Math.min(1, Math.max(0, progress));
    for (const { object, base, offset } of snapshots) {
      object.position.copy(base).addScaledVector(offset, amount);
    }
  };
  return { setProgress, reset: (): void => setProgress(0) };
}
