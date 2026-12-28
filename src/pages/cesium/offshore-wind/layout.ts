/** 海上风场局部坐标以米为单位，x 向东，y 向北。机组从南到北逐排编号。 */
export interface Site {
  id: number;
  x: number;
  y: number;
}

const columns = 5;
export const station: Site = { id: 0, x: -235, y: -153 };
export const units: Site[] = Array.from({ length: 4 * columns }, (_: unknown, index: number): Site => {
  const row = Math.floor(index / columns);
  const col = index % columns;
  return { id: index + 1, x: (col - 2) * 188 + (row % 2 ? 36 : 0), y: row * 179 };
});

/** 每段集电海缆以起点机组编号标识。到站为止，不包含升压站的送出海缆。 */
export function feeder(unit: number): number[] {
  if (!Number.isInteger(unit) || unit < 1 || unit > units.length) return [];
  const segments: number[] = [];
  for (let id = unit; id > 0; id -= columns) segments.push(id);
  return segments;
}

type Point = Pick<Site, "x" | "y">;

/** 按三次贝塞尔曲线采样。各段共用机组或升压站的精确端点。 */
function sampleCable(start: Point, first: Point, second: Point, end: Point): [number, number, number][] {
  const segments = 32;
  return Array.from({ length: segments + 1 }, (_: unknown, index: number): [number, number, number] => {
    const t = index / segments;
    const s = 1 - t;
    const a = s * s * s;
    const b = 3 * s * s * t;
    const c = 3 * s * t * t;
    const d = t * t * t;
    return [
      a * start.x + b * first.x + c * second.x + d * end.x,
      a * start.y + b * first.y + c * second.y + d * end.y,
      -28,
    ];
  });
}

export function cablePath(site: Site): [number, number, number][] {
  if (site.id === station.id) {
    return sampleCable(site, { x: site.x, y: -341 }, { x: 148, y: -426 }, { x: 515, y: -492 });
  }
  if (!Number.isInteger(site.id) || site.id < 1 || site.id > units.length) return [];
  if (site.id <= columns) {
    const col = site.id - 1;
    return sampleCable(site, { x: site.x, y: -46 - col * 13 }, { x: station.x + (col - 2) * 9, y: -91 - col * 9 }, station);
  }
  const next = units[site.id - columns - 1];
  return sampleCable(site, { x: site.x, y: site.y - 66 }, { x: next.x, y: next.y + 66 }, next);
}
