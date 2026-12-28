export type FarmView = "near" | "field" | "orbit" | "grid" | "station";

export interface OffshoreSnapshot {
  unit: number;
  position: [number, number, number];
  heading: number;
  pitch: number;
  roll: number;
  view: FarmView;
  range: number;
  elapsed: number;
  manual: boolean;
  flow: boolean;
  labels: boolean;
  night: boolean;
  running: boolean;
}

export function unitName(unit: number): string {
  return `WT-${String(unit).padStart(2, "0")}`;
}

// 使用可往返的十进制字符串，不经过展示精度舍入。
function decimal(value: number): string {
  return Object.is(value, -0) ? "-0" : String(value);
}

function fields(snapshot: OffshoreSnapshot): Record<string, string> {
  const [x, y, z] = snapshot.position;
  return {
    from: "offshore", unit: String(snapshot.unit),
    x: decimal(x), y: decimal(y), z: decimal(z),
    heading: decimal(snapshot.heading), pitch: decimal(snapshot.pitch), roll: decimal(snapshot.roll),
    view: snapshot.view, range: decimal(snapshot.range), elapsed: decimal(snapshot.elapsed),
    manual: snapshot.manual ? "1" : "0", flow: snapshot.flow ? "1" : "0", labels: snapshot.labels ? "1" : "0",
    night: snapshot.night ? "1" : "0", running: snapshot.running ? "1" : "0",
  };
}

/** 直接用作 React Router 的 search 字段，坐标为 ECEF，角度为弧度。 */
export function encodeOffshore(snapshot: OffshoreSnapshot): string {
  return `?${new URLSearchParams(fields(snapshot))}`;
}

export function decodeOffshore(search: string): OffshoreSnapshot | null {
  const params = new URLSearchParams(search);
  if (params.get("from") !== "offshore") return null;

  const unit = Number(params.get("unit"));
  if (!Number.isInteger(unit) || unit < 1 || unit > 20) return null;
  const x = Number(params.get("x"));
  const y = Number(params.get("y"));
  const z = Number(params.get("z"));
  // 相机不能位于地心，坐标平方和溢出也会导致视角计算失败。
  const radiusSquared = x * x + y * y + z * z;
  if (!Number.isFinite(radiusSquared) || radiusSquared === 0) return null;
  const heading = Number(params.get("heading"));
  const pitch = Number(params.get("pitch"));
  const roll = Number(params.get("roll"));
  if (!(Math.abs(heading) <= 2 * Math.PI && Math.abs(pitch) <= Math.PI / 2 && Math.abs(roll) <= 2 * Math.PI)) return null;

  const view = params.get("view");
  const range = Number(params.get("range"));
  if (view !== "near" && view !== "field" && view !== "orbit" && view !== "grid" && view !== "station") return null;
  if (!(range >= 18 && range <= 6000)) return null;
  const elapsed = Number(params.get("elapsed"));
  if (!Number.isFinite(elapsed) || elapsed < 0) return null;
  const snapshot: OffshoreSnapshot = {
    unit, position: [x, y, z], heading, pitch, roll,
    view, range, elapsed, manual: params.get("manual") === "1", flow: params.get("flow") === "1", labels: params.get("labels") === "1",
    night: params.get("night") === "1", running: params.get("running") === "1",
  };
  // 核对每个原始值，拒绝缺失、重复、非法开关以及被 Number 隐式转为零的空串，允许键顺序变化。
  const entries = Object.entries(fields(snapshot));
  if (params.size !== entries.length || entries.some(([key, value]: [string, string]): boolean => params.get(key) !== value)) return null;
  return snapshot;
}
