export interface Location {
  lon: number;
  lat: number;
}

export interface Vector {
  east: number;
  north: number;
}

export const layers = ["近地面", "850 hPa", "500 hPa"] as const;
export type Layer = typeof layers[number];
export const bounds = { west: 99, east: 155, south: -1, north: 43 };
const step = 1 / 6;
export const width = Math.round((bounds.east - bounds.west) / step) + 1;
export const height = Math.round((bounds.north - bounds.south) / step) + 1;

export function eye(hour: number): Location {
  const t = hour / 24;
  return { lon: 131 - 7.6 * t + 1.6 * t * t, lat: 17.4 + 2.4 * t + 3 * t * t };
}

export function inside(lon: number, lat: number): boolean {
  return lon >= bounds.west && lon <= bounds.east && lat >= bounds.south && lat <= bounds.north;
}

// 数值全部由理想化北半球涡旋合成。气压层决定风眼半径、近地辐合及背景气流，不对应任何历史气象事件。
export function generateField(hour: number, layer: Layer): Float32Array {
  const data = new Float32Array(width * height * 2);
  const center = eye(hour);
  const index = layers.indexOf(layer);
  const radius = [1.1, 1.32, 2.05][index];
  const strength = [41, 48, 31][index] * (.83 + .17 * Math.sin(hour * Math.PI / 24));
  const inflow = [.21, .12, -.04][index];
  for (let row = 0; row < height; row++) {
    const lat = bounds.north - row * step;
    const cos = Math.cos(lat * Math.PI / 180);
    const y = lat - center.lat;
    for (let col = 0; col < width; col++) {
      const x = (bounds.west + col * step - center.lon) * cos;
      const r = Math.hypot(x, y);
      const theta = Math.atan2(y, x);
      const arm = Math.cos(3 * theta + 5 * Math.log1p(r) - hour * .25);
      const bands = 1 + .13 * arm + .055 * Math.sin(6 * theta + 3 * r - hour * .6);
      const spin = strength * bands * 2 * radius / (r * r + radius * radius);
      const stream = Math.min(1, r / 6);
      const k = 2 * (row * width + col);
      data[k] = (-y - x * inflow) * spin + stream * (index * 5 - 5 + 4 * Math.cos(y * .45 + x * .23));
      data[k + 1] = (x - y * inflow) * spin + stream * (2.2 + 3.4 * Math.sin(x * .39 + y * .21 + hour * .1));
    }
  }
  return data;
}

// 经度向东、纬度向北，数组由北向南逐行存放。边界位于最后一个插值单元的右边或下边。
export function interpolate(data: Float32Array, lon: number, lat: number, out: Vector): boolean {
  if (!inside(lon, lat)) return false;
  const x = (lon - bounds.west) / step, y = (bounds.north - lat) / step;
  const col = Math.min(width - 2, Math.floor(x)), row = Math.min(height - 2, Math.floor(y));
  const u = x - col, v = y - row;
  const k = (row * width + col) * 2, next = k + width * 2;
  out.east = (data[k] * (1 - u) + data[k + 2] * u) * (1 - v) + (data[next] * (1 - u) + data[next + 2] * u) * v;
  out.north = (data[k + 1] * (1 - u) + data[k + 3] * u) * (1 - v) + (data[next + 1] * (1 - u) + data[next + 3] * u) * v;
  return true;
}

export function measurement(data: Float32Array, point: Location): { speed: number; bearing: number } {
  const wind = { east: 0, north: 0 };
  interpolate(data, point.lon, point.lat, wind);
  return {
    speed: Math.hypot(wind.east, wind.north),
    bearing: (Math.atan2(-wind.east, -wind.north) * 180 / Math.PI + 360) % 360,
  };
}

export function advect(point: Location, wind: Vector, seconds: number): void {
  // 压缩物理时间以展示风向，东西速度按所在纬圈的长度换算。
  const scale = seconds * 5900 / 111320;
  point.lon += wind.east * scale / Math.cos(point.lat * Math.PI / 180);
  point.lat += wind.north * scale;
}
