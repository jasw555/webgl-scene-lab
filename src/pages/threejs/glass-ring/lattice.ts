import { Color, Vector3 } from "three";

export interface Tile {
  origin: Vector3;
  offset: Vector3;
  velocity: Vector3;
  size: number;
  phase: number;
  color: Color;
}

// 用连续的波面排列方块，保留行列的节奏，靠近边缘和环孔处逐渐收小。
export function makeTiles(): Tile[] {
  const tiles: Tile[] = [];
  for (let row = -7; row <= 7; row++) {
    for (let column = -12; column <= 12; column++) {
      const x = column * 0.218;
      const y = row * 0.218;
      const phase = x * 2.4 - y * 1.2;
      const strength = Math.min(1, (13 - Math.abs(column)) / 4, (8 - Math.abs(row)) / 3);
      const color = new Color("#3276bd").lerp(new Color("#7af8ec"), (1 + Math.sin(phase * 0.78)) / 2);
      if ((column + 2 * row) % 9 === 0) color.set("#ff9871");
      else if ((3 * column - row) % 5 === 0) color.set("#becbff");
      tiles.push({
        origin: new Vector3(x, y, -1.04 + 0.18 * Math.sin(phase)),
        offset: new Vector3(), velocity: new Vector3(), phase, color,
        size: strength * (0.121 + 0.04 * Math.cos(column * 2.42 + row * 1.31)),
      });
    }
  }
  return tiles;
}

// 求解阻尼振子在这一帧内的解析解。指针从两侧快速掠过时，位移和速度都连续。
export function stepTile(tile: Tile, force: Vector3, dt: number): void {
  const decay = Math.exp(-9 * dt);
  const sine = Math.sin(15 * dt) / 15;
  const cosine = Math.cos(15 * dt);
  const { offset, velocity } = tile;
  offset.sub(force);
  for (const axis of ["x", "y", "z"] as const) {
    const x = offset[axis];
    const v = velocity[axis];
    offset[axis] = decay * (x * cosine + (v + 9 * x) * sine);
    velocity[axis] = decay * (v * cosine - (9 * v + 306 * x) * sine);
  }
  offset.add(force);
}
