import { CatmullRomCurve3, PlaneGeometry, Quaternion, Vector3 } from "three";

export const PIN = 3.19;
export const LINK = .82;
export const CLIP = 1.94;
export const REST = PIN - 3 * LINK - CLIP;

export function constrainHand(position: Vector3): void {
  // 按住卡片时允许把绳子提松，向下甩时则将目标限制在挂点可达的球内。
  position.y = Math.min(position.y, 1.14) - PIN;
  position.clampLength(0, LINK * 3 + CLIP);
  position.y += PIN;
}

export function yawError(rotation: Quaternion, back: boolean): number {
  const { x, y, z, w } = rotation;
  const direction = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
  const delta = (back ? Math.PI : 0) - direction;
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}

const steps = 36;
export function createStrap(): { geometry: PlaneGeometry; curve: CatmullRomCurve3; update: () => void } {
  const curve = new CatmullRomCurve3(Array.from({ length: 4 }, (): Vector3 => new Vector3()));
  const geometry = new PlaneGeometry(.29, 3, 1, steps);
  const pos = geometry.attributes.position;
  const center = new Vector3();
  const tangent = new Vector3();
  const edge = new Vector3();
  function update(): void {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      curve.getPoint(t, center);
      curve.getTangent(t, tangent);
      edge.set(-tangent.y, tangent.x, 0).normalize().multiplyScalar(.145);
      pos.setXYZ(i * 2, center.x - edge.x, center.y - edge.y, center.z);
      pos.setXYZ(i * 2 + 1, center.x + edge.x, center.y + edge.y, center.z);
    }
    pos.needsUpdate = true;
  }
  return { geometry, curve, update };
}
