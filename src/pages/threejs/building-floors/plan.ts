// 园区几何、户型和环路由 MIT 案例改编，授权见 public/licenses/building-floors.txt。
export const TAU = Math.PI * 2;
export function random(seed: number): () => number {
  return (): number => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export interface Tower {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  r: number;
  n: number;
}

export const towers: Tower[] = [
  { id: "A", name: "总部大厦", x: -17, z: -18, w: 37, d: 31, r: 5, n: 20 },
  { id: "B", name: "研发中心", x: 40, z: -15, w: 35, d: 30, r: 4, n: 14 },
  { id: "C", name: "会议中心", x: -46, z: 17, w: 39, d: 26, r: 5, n: 8 },
];
export const levelHeight = 4.1;

export interface FloorPlan {
  k: number;
  rooms: { id: string; name: string }[];
}

const layouts = [
  ["接待大厅", "访客中心", "服务台", "等候区"],
  ["开放办公区", "多功能厅", "休闲区", "洽谈室"],
  ["联合工位", "项目会议室", "茶水区", "研发工位"],
  ["协作办公区", "培训室", "会客厅", "独立办公室"],
];

export function floorPlan(tower: Tower, level: number): FloorPlan {
  if (!Number.isInteger(level) || level < 1 || level > tower.n) throw new RangeError("楼层超出楼栋范围");
  const k = level === 1 ? 0 : (level + tower.n) % 3 + 1;
  const prefix = tower.id + String(level).padStart(2, "0");
  return { k, rooms: layouts[k].map((name: string, i: number) => ({ name, id: prefix + "0" + (i + 1) })) };
}

export interface Circuit {
  at(s: number): [number, number, number];
  length: number;
}

/** 沿直道和四段相切圆弧，以行驶距离求车辆位置和朝向。 */
export function circuit(x: number, z: number, r: number, lane = 0): Circuit {
  const rx = x - r,
    rz = z - r,
    rad = r + lane;
  const segments = [
    2 * rx,
    (rad * Math.PI) / 2,
    2 * rz,
    (rad * Math.PI) / 2,
    2 * rx,
    (rad * Math.PI) / 2,
    2 * rz,
    (rad * Math.PI) / 2,
  ];
  const length = segments.reduce((a: number, b: number): number => a + b, 0);
  const corners = [
    [rx, rz],
    [rx, -rz],
    [-rx, -rz],
    [-rx, rz],
  ];
  function at(s: number): [number, number, number] {
    let d = ((s % length) + length) % length,
      i = 0;
    while (i < 7 && d > segments[i]) d -= segments[i++];
    if (i === 0) return [-rx + d, z + lane, 0];
    if (i === 2) return [x + lane, rz - d, Math.PI / 2];
    if (i === 4) return [rx - d, -z - lane, Math.PI];
    if (i === 6) return [-x - lane, -rz + d, Math.PI * 1.5];
    const j = (i - 1) / 2,
      [a, b] = corners[j],
      yaw = (j * Math.PI) / 2 + d / rad;
    return [a + rad * Math.sin(yaw), b + rad * Math.cos(yaw), yaw];
  }
  return { at, length };
}
