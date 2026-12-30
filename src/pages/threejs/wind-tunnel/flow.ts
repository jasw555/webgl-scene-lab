// 单位为格点和时间步。速度、压力和涡量只用于比较不同截面的绕流现象。
export const width = 208;
export const height = 88;
export const profiles = {
  cylinder: { name: "圆柱", rx: 9, ry: 9, power: 2 },
  pier: { name: "桥墩", rx: 7, ry: 11, power: 6 },
  ellipse: { name: "椭圆", rx: 17, ry: 5, power: 2 },
};
export type Profile = keyof typeof profiles;
const cells = width * height;
const stride = width * 9;
const omega = 1 / 0.56;

// D2Q9 单松弛时间碰撞。依次存储静止、东、西、北、南、东北、西南、西北、东南。
function collide(f: Float32Array, i: number, rho: number, u: number, v: number, rate: number): void {
  const a = 1 - 1.5 * (u * u + v * v);
  const w = rho * rate / 9;
  const keep = 1 - rate;
  const ex = 3 * u, ey = 3 * v;
  const ne = ex + ey, nw = ey - ex;
  const ax = a + 0.5 * ex * ex, ay = a + 0.5 * ey * ey;
  const an = a + 0.5 * ne * ne, aw = a + 0.5 * nw * nw;
  f[i] = keep * f[i] + 4 * w * a;
  f[i + 1] = keep * f[i + 1] + w * (ax + ex);
  f[i + 2] = keep * f[i + 2] + w * (ax - ex);
  f[i + 3] = keep * f[i + 3] + w * (ay + ey);
  f[i + 4] = keep * f[i + 4] + w * (ay - ey);
  f[i + 5] = keep * f[i + 5] + 0.25 * w * (an + ne);
  f[i + 6] = keep * f[i + 6] + 0.25 * w * (an - ne);
  f[i + 7] = keep * f[i + 7] + 0.25 * w * (aw + nw);
  f[i + 8] = keep * f[i + 8] + 0.25 * w * (aw - nw);
}

export class TunnelFlow {
  readonly u = new Float32Array(cells);
  readonly v = new Float32Array(cells);
  readonly pressure = new Float32Array(cells);
  readonly solid = new Uint8Array(cells);
  private current = new Float32Array(cells * 9);
  private next = new Float32Array(cells * 9);
  profile: Profile = "cylinder";
  x = 50;
  y = height / 2;
  inlet = 0.09;

  constructor() {
    this.move(this.x, this.y, this.profile);
    // 以交替的局部旋涡作为初场，便于暂停时直接观察。后续演化只由迁移、碰撞和边界决定。
    for (let n = 0; n < cells; n++) {
      if (this.solid[n]) continue;
      const x = n % width - this.x + 0.5, y = Math.floor(n / width) - this.y + 0.5;
      const r2 = x * x + y * y;
      const b = 81 / (r2 * r2);
      let u = this.inlet * (1 - b * (x * x - y * y)), v = -2 * this.inlet * b * x * y;
      for (let k = 0; k < 6; k++) {
        const side = k % 2 ? 1 : -1;
        const dx = x - 18 - 26 * k, dy = y - side * 6;
        const spin = 0.013 * side * Math.exp(-(dx * dx + dy * dy) / 180);
        u += spin * dy;
        v -= spin * dx;
      }
      collide(this.current, n * 9, 1, u, v, 1);
    }
    this.advance(14);
  }

  move(x: number, y: number, profile: Profile): void {
    const { rx, ry, power } = profiles[profile];
    this.x = Math.round(Math.max(rx + 9, Math.min(width - rx - 20, x)));
    this.y = Math.round(Math.max(ry + 8, Math.min(height - ry - 8, y)));
    this.profile = profile;
    for (let n = 0; n < cells; n++) {
      const dx = (n % width + 0.5 - this.x) / rx;
      const dy = (Math.floor(n / width) + 0.5 - this.y) / ry;
      const inside = Math.abs(dx) < 1 && Math.abs(dy) < 1 && dx ** power + dy ** power < 1;
      if (!inside && this.solid[n]) {
        // 仅在时间推进时施加无滑移边界，暂停拖动不应在速度场上擦出整条轨迹。
        if (this.u[n] === 0 && this.v[n] === 0) this.u[n] = this.inlet;
        collide(this.current, n * 9, 1, this.u[n], this.v[n], 1);
      }
      this.solid[n] = Number(inside);
    }
  }

  advance(steps: number): void {
    for (let step = 0; step < steps; step++) {
      const f = this.current, g = this.next;
      const { u, v, solid, pressure } = this;
      for (let n = 0; n < cells; n++) {
        if (solid[n]) {
          u[n] = v[n] = pressure[n] = 0;
          continue;
        }
        const i = n * 9;
        const x = n % width;
        if (x === 0) {
          collide(g, i, 1, this.inlet, 0, 1);
          u[n] = this.inlet;
          continue;
        }
        if (x === width - 1) {
          for (let k = 0; k < 9; k++) g[i + k] = g[i + k - 9];
          u[n] = u[n - 1];
          v[n] = v[n - 1];
          pressure[n] = pressure[n - 1];
          continue;
        }
        // 反向取样。固体界面原路反弹，上下风洞壁只反转法向分量。
        const bottom = n < width, top = n >= cells - width;
        g[i] = f[i];
        const e = g[i + 1] = f[solid[n - 1] ? i + 2 : i - 8];
        const w = g[i + 2] = f[solid[n + 1] ? i + 1 : i + 11];
        const a = g[i + 3] = f[bottom || solid[n - width] ? i + 4 : i - stride + 3];
        const b = g[i + 4] = f[top || solid[n + width] ? i + 3 : i + stride + 4];
        const ne = g[i + 5] = f[bottom ? i - 1 : solid[n - width - 1] ? i + 6 : i - stride - 4];
        const sw = g[i + 6] = f[top ? i + 16 : solid[n + width + 1] ? i + 5 : i + stride + 15];
        const nw = g[i + 7] = f[bottom ? i + 15 : solid[n - width + 1] ? i + 8 : i - stride + 16];
        const se = g[i + 8] = f[top ? i - 4 : solid[n + width - 1] ? i + 7 : i + stride - 1];
        const rho = g[i] + e + w + a + b + ne + sw + nw + se;
        u[n] = (e - w + ne - sw - nw + se) / rho;
        v[n] = (a - b + ne - sw + nw - se) / rho;
        pressure[n] = (rho - 1) / 3;
        collide(g, i, rho, u[n], v[n], omega);
      }
      this.current = g;
      this.next = f;
    }
  }
}
