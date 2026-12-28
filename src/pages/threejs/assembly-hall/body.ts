import * as T from 'three';
import { hinge } from './cycle.ts';
import type { Fabric } from '../../../shared/threejs/effects/fabric.ts';

type Point = T.Vector3Tuple;
type Curve = (t: number) => Point;
type Surface = (u: number, v: number) => Point;

export interface CarBody {
  shell: T.Group;
  door: T.Group;
  paint: T.MeshPhysicalMaterial;
}

interface Panels {
  positions: number[];
  uv: number[];
  indices: number[];
}

const pi = Math.PI;
const mix = T.MathUtils.lerp;
const ease = T.MathUtils.smoothstep;
const bell = (x: number): number => Math.exp(-x * x);

function between(a: Point, b: Point, t: number): Point {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

/** 在统一车身坐标中放样，最后分别转换到车身、前门局部坐标。 */
class Skin {
  private readonly groups = new Map<T.Material, Panels>();

  patch(material: T.Material, columns: number, rows: number, point: Surface, flip: boolean = false): void {
    let group = this.groups.get(material);
    if (!group) {
      group = { positions: [], uv: [], indices: [] };
      this.groups.set(material, group);
    }
    const start = group.positions.length / 3;
    const stride = columns + 1;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const u = i / columns;
        const v = j / rows;
        group.positions.push(...point(u, v));
        group.uv.push(u, v);
        if (!i || !j) continue;
        const d = start + j * stride + i;
        const a = d - stride - 1;
        const b = flip ? d - 1 : a + 1;
        const c = flip ? a + 1 : d - 1;
        group.indices.push(a, b, d, a, d, c);
      }
    }
  }

  // 沿曲线平行输运局部截面，供压条、密封圈和灯带使用。
  trim(material: T.Material, radius: number, curve: Curve, segments: number = 20): void {
    const points = Array.from({ length: segments + 1 }, (_: unknown, i: number): T.Vector3 =>
      new T.Vector3(...curve(i / segments)));
    const path = new T.CatmullRomCurve3(points);
    const frame = path.computeFrenetFrames(segments, false);
    const p = new T.Vector3();
    this.patch(material, 6, segments, (u: number, v: number): Point => {
      const i = Math.round(v * segments);
      const a = 2 * pi * u;
      return p.copy(points[i]).addScaledVector(frame.normals[i], radius * Math.cos(a))
        .addScaledVector(frame.binormals[i], radius * Math.sin(a)).toArray();
    });
  }

  finish(target: T.Group): void {
    for (const [material, data] of this.groups) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(data.positions, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
      geometry.setIndex(data.indices);
      geometry.translate(-target.position.x, -target.position.y, -target.position.z);
      geometry.computeVertexNormals();
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = !material.transparent;
      mesh.receiveShadow = true;
      target.add(mesh);
    }
    this.groups.clear();
  }
}

// 侧围腰线、双肩和下裙沿车长连续变化。轮拱与车门共用同一曲面。
function belt(x: number): number {
  return 0.98 + 0.092 * ease(-x, 0.1, 1.72) - 0.215 * ease(x, 1.32, 2.5) - 0.092 * ease(-x, 1.88, 2.41);
}

function bottom(x: number): number {
  return 0.228 + 0.049 * ease(Math.abs(x), 1.78, 2.27);
}

function width(x: number, y: number): number {
  const arch = bell((x - 1.46) / 0.51) + bell((x + 1.42) / 0.55);
  const shoulder = belt(x) - y;
  const taper = 0.186 * ease(x, 1.95, 2.4) + 0.151 * ease(-x, 2, 2.4);
  return 0.924 + 0.009 * arch - taper - 0.073 * (1 - ease(y, 0.22, 0.52))
    - 0.009 * bell((shoulder - 0.23) / 0.048) + 0.006 * bell((shoulder - 0.14) / 0.031)
    - 0.038 * (1 - ease(shoulder, 0.035, 0.116)) - 0.013 * bell((y - 0.431) / 0.031);
}

function side(x: number, y: number, s: number): Point {
  return [x, y, s * width(x, y)];
}

function shoulder(x: number, v: number, s: number): Point {
  const angle = v * pi / 2;
  const low = belt(x) - 0.035;
  return [x, low + 0.035 * Math.sin(angle), s * (width(x, low) - 0.048 * (1 - Math.cos(angle)))];
}

function roof(x: number, q: number): Point {
  const t = (x + 0.285) / 0.655;
  return [x, 1.53 - 0.049 * t * t - 0.046 * q * q, q * (0.696 - 0.019 * t * t)];
}

function windscreen(front: boolean, q: number, v: number): Point {
  const a = shoulder(front ? 0.94 : -1.74, 1, q);
  a[0] += (front ? 0.25 : -0.19) * (1 - q * q);
  const b = roof(front ? 0.37 : -0.94, q);
  const p = between(a, b, v);
  const arch = Math.sin(pi * v);
  p[1] += 0.026 * arch;
  p[2] += 0.018 * q * arch;
  return p;
}

function windowPoint(front: boolean, s: number, u: number, v: number): Point {
  const low = front ? mix(-0.21, 0.94, u) : mix(-1.74, -0.21, u);
  const high = front ? mix(-0.21, 0.37, u) : mix(-0.94, -0.21, u);
  const p = between(shoulder(low, 1, s), roof(high, s), v);
  p[1] += 0.026 * Math.sin(pi * v);
  p[2] += s * 0.018 * Math.sin(pi * v);
  return p;
}

// 机盖及行李厢盖在纵向拱起，两侧压出顺着灯眉延伸的筋线。
function deck(dir: number, q: number, t: number): Point {
  const x = mix(dir > 0 ? 0.94 : -1.74, dir * 2.27, t);
  const p = shoulder(x, 1, q);
  const crown = 1 - q * q;
  p[0] += dir * mix((dir > 0 ? 0.25 : 0.19) * crown, 0.16 * (1 - q ** 6), t);
  p[1] += 0.04 * crown * t + Math.sin(t * pi) * (0.025 * crown + 0.018 * bell((Math.abs(q) - 0.72) / 0.08));
  return p;
}

function fascia(dir: number, q: number, y: number, lift: number = 0): Point {
  const x = dir * 2.27;
  const h = belt(x);
  const low = h - 0.035;
  const p = y <= low ? side(x, y, q) : shoulder(x, Math.asin(Math.min(1, (y - low) / 0.035)) * 2 / pi, q);
  const c = 1 - q * q;
  p[0] += dir * (0.16 * (1 - q ** 6) - c * (0.032 * bell((y - 0.54) / 0.058)
    + 0.049 * (1 - ease(y, 0.27, 0.37)) + 0.018 * (1 - ease(y, h - 0.06, h))) + lift);
  p[1] += c * 0.04 * ease(y, 0.56, h);
  return p;
}

interface Finishes {
  paint: T.MeshPhysicalMaterial;
  dark: T.MeshStandardMaterial;
  chrome: T.MeshStandardMaterial;
  glass: T.MeshPhysicalMaterial;
  white: T.MeshBasicMaterial;
  red: T.MeshBasicMaterial;
  bare: boolean;
}

function buildSide(body: Skin, door: Skin, m: Finishes, s: number): void {
  const { paint, dark, bare } = m;
  const front = s > 0 ? door : body;
  const inset = (p: Point, d: number): Point => [p[0], p[1], p[2] - s * d];
  const archR = 0.402;
  function band(target: Skin, from: number, to: number, opening: boolean = false): void {
    const n = Math.max(5, Math.ceil((to - from) * 25));
    target.patch(paint, n, 26, (u: number, v: number): Point => {
      const x = mix(from, to, u);
      return side(x, mix(opening ? 0.39 : bottom(x), belt(x) - 0.035, v), s);
    }, s < 0);
    target.patch(paint, n, 6, (u: number, v: number): Point => shoulder(mix(from, to, u), v, s), s < 0);
  }
  band(body, -2.27, -1.42 - archR);
  band(body, -1.42 + archR, -0.21);
  band(body, 0.94, 1.46 - archR);
  band(body, 1.46 + archR, 2.27);
  band(front, -0.21, 0.94, true);

  for (const center of [-1.42, 1.46]) {
    const arc = (u: number, r: number): Point =>
      side(center - r * Math.cos(u * pi), 0.35 + r * Math.sin(u * pi), s);
    body.patch(paint, 44, 22, (u: number, v: number): Point => {
      const [x, y] = arc(u, archR);
      return side(x, mix(y, belt(x) - 0.035, v), s);
    }, s < 0);
    body.patch(paint, 44, 6, (u: number, v: number): Point => shoulder(arc(u, archR)[0], v, s), s < 0);
    // 翻边向轮舱内部回折，轮胎上方留出 52 mm。
    body.patch(paint, 44, 4, (u: number, v: number): Point =>
      inset(arc(u, archR), v * 0.073), s < 0);
    body.patch(paint, 44, 5, (u: number, v: number): Point =>
      inset(arc(u, archR + 0.045 * v), -0.002 - 0.007 * Math.sin(pi * v)), s < 0);
    for (const d of [-1, 1]) {
      const x = center + d * archR;
      body.patch(paint, 3, 4, (u: number, v: number): Point =>
        inset(side(x, mix(bottom(x), 0.35, u), s), v * 0.073));
    }
    if (!bare) {
      body.trim(dark, 0.007, (t: number): Point => arc(t, archR), 40);
      body.patch(dark, 44, 2, (u: number, v: number): Point => inset(arc(u, archR + 0.007), 0.07 + v * 0.224));
    }
  }

  body.patch(paint, 20, 8, (u: number, v: number): Point => side(mix(-0.21, 0.94, u), mix(0.228, 0.39, v), s), s < 0);
  body.patch(paint, 18, 2, (u: number, v: number): Point => inset(side(mix(-0.21, 0.94, u), 0.39, s), v * 0.156));
  const sill: Curve = (t: number): Point => side(mix(-0.21, 0.94, t), 0.39, s);
  front.patch(paint, 12, 2, (u: number, v: number): Point => {
    const p = inset(sill(u), 0.071 * v);
    p[1] += 0.004 * v;
    return p;
  });
  front.patch(paint, 24, 3, (u: number, v: number): Point => {
    const p = shoulder(mix(-0.21, 0.94, u), 1, s);
    return [p[0], p[1] - v * 0.018, p[2] - s * v * 0.068];
  });
  for (const x of [-0.21, 0.94]) {
    const seam: Curve = (t: number): Point => t < 0.93
      ? side(x, mix(0.39, belt(x) - 0.035, t / 0.93), s)
      : shoulder(x, (t - 0.93) / 0.07, s);
    body.patch(paint, 28, 2, (u: number, v: number): Point => inset(seam(u), 0.138 * v));
    front.patch(paint, 28, 2, (u: number, v: number): Point => {
      const p = inset(seam(u), 0.071 * v);
      p[0] += (x > 0 ? -1 : 1) * 0.008 * v;
      return p;
    });
    if (!bare) body.trim(dark, 0.006, seam, 28);
  }
  if (bare) return;
  body.trim(dark, 0.005, sill);
  body.trim(dark, 0.005, (t: number): Point => {
    const x = -0.947 - 0.272 * ease(t, 0.38, 0.98);
    return side(x, mix(0.39, belt(x) - 0.035, t), s);
  });
  body.trim(dark, 0.004, (t: number): Point => side(mix(-0.947, -0.21, t), 0.39, s));
  body.patch(dark, 25, 4, (u: number, v: number): Point =>
    inset(side(mix(-1.014, 1.055, u), mix(0.23, 0.272, v), s), -0.009 - 0.012 * Math.sin(pi * v)));
  body.trim(m.chrome, 0.005, (t: number): Point =>
    inset(side(mix(-0.96, 1.02, t), 0.277, s), -0.007));
  // 门内衬为独立的内侧曲面，开门时仍保持车门的实体厚度。
  front.patch(dark, 21, 12, (u: number, v: number): Point => {
    const x = mix(-0.205, 0.932, u);
    return [x, mix(0.393, belt(x) - 0.017, v), s * (0.827 - 0.055 * v - 0.026 * Math.sin(v * pi))];
  }, s > 0);
  front.trim(dark, 0.031, (t: number): Point => [mix(-0.14, 0.63, t), 0.652 + t * 0.048, s * 0.765]);
  front.trim(m.chrome, 0.009, (t: number): Point => [mix(0.235, 0.383, t), 0.81 + t * 0.023, s * 0.759]);
}

function cabin(body: Skin, door: Skin, m: Finishes): void {
  const { paint, dark, glass, bare } = m;
  body.patch(paint, 25, 26, (u: number, v: number): Point => roof(mix(-0.94, 0.37, u), v * 2 - 1), true);
  // 每一片玻璃都嵌在独立的窗框内。白车身直接保留窗洞。
  for (const front of [true, false]) {
    const window: Surface = (u: number, v: number): Point => windscreen(front, 2 * u - 1, v);
    const border = bare ? paint : dark;
    const strip = (lo: number, hi: number, min: number, max: number, mat: T.Material): void => {
      body.patch(mat, hi - lo < 0.1 ? 3 : 28, max - min < 0.1 ? 2 : 16, (u: number, v: number): Point =>
        window(mix(lo, hi, u), mix(min, max, v)), front);
    };
    strip(0, 1, 0, 0.05, border);
    strip(0, 1, 0.956, 1, border);
    strip(0, 0.026, 0.05, 0.956, border);
    strip(0.974, 1, 0.05, 0.956, border);
    if (!bare) strip(0.026, 0.974, 0.05, 0.956, glass);
    for (const s of [-1, 1]) {
      const target = front && s > 0 ? door : body;
      const point: Surface = (u: number, v: number): Point => windowPoint(front, s, u, v);
      const panel = (group: Skin, lo: number, hi: number, min: number, max: number, mat: T.Material): void => {
        group.patch(mat, Math.max(2, Math.ceil((hi - lo) * 24)), Math.max(2, Math.ceil((max - min) * 18)),
          (u: number, v: number): Point => point(mix(lo, hi, u), mix(min, max, v)), s < 0);
      };
      const left = front ? 0.065 : 0.19;
      const right = front ? 0.91 : 0.928;
      panel(body, 0, 1, 0.963, 1, paint);
      if (front) {
        panel(body, 0.95, 1, 0, 0.963, paint);
        panel(target, right, 0.95, 0, 0.963, border);
        panel(target, 0, left, 0, 0.963, border);
      } else {
        panel(body, 0, left - 0.025, 0, 0.963, paint);
        panel(body, left - 0.025, left, 0, 0.963, border);
        panel(body, right, 1, 0, 0.963, border);
      }
      panel(target, left, right, 0, 0.047, border);
      panel(target, left, right, 0.923, 0.963, border);
      if (bare) continue;
      panel(target, left, right, 0.047, 0.923, glass);
      target.trim(m.chrome, 0.007, (t: number): Point => point(front ? 0.95 * t : mix(left, 1, t), 0.018));
      body.trim(paint, 0.014, (t: number): Point => windscreen(front, s, t));
      body.trim(paint, 0.012, (t: number): Point => point(t, 1));
      if (!front) body.trim(dark, 0.013, (t: number): Point => point(0.39, t));
      if (front) {
        target.trim(dark, 0.012, (t: number): Point => point(0.012, t * 0.947));
        target.trim(dark, 0.01, (t: number): Point => point(t * 0.94, 0.94));
      }
    }
  }
}

function noseAndTail(body: Skin, m: Finishes, dir: number): void {
  const { paint, chrome, dark, white, red, bare } = m;
  const h = belt(2.27 * dir);
  const front = dir > 0;
  const at = (q: number, y: number, lift: number = 0): Point => fascia(dir, q, y, lift);
  body.patch(paint, 48, 28, (u: number, v: number): Point => deck(dir, 2 * u - 1, v), !front);
  body.patch(paint, 48, 26, (u: number, v: number): Point =>
    at(2 * u - 1, mix(bottom(2.27), h - 0.035, v)), front);
  body.patch(paint, 48, 6, (u: number, v: number): Point =>
    at(2 * u - 1, h - 0.035 + 0.035 * Math.sin(v * pi / 2)), front);
  // 底部折边与左右侧裙相接。
  body.patch(paint, 44, 3, (u: number, v: number): Point => {
    const p = at(2 * u - 1, bottom(2.27));
    p[0] -= dir * v * 0.124;
    p[1] += v * 0.014;
    return p;
  });
  if (bare) return;
  body.trim(dark, 0.006, (t: number): Point => deck(dir, 2 * t - 1, 0.014), 34);
  body.trim(dark, 0.005, (t: number): Point => deck(dir, 2 * t - 1, 0.974), 34);
  body.trim(dark, 0.019, (t: number): Point => at(2 * t - 1, 0.292, 0.003), 34);
  body.trim(chrome, 0.005, (t: number): Point => at(1.86 * t - 0.93, 0.315, 0.005), 30);
  const grille: Surface = (u: number, v: number): Point => {
    const reach = (front ? 0.649 - v * 0.115 : 0.733) - 0.036 * (2 * v - 1) ** 8;
    const q = (2 * u - 1) * reach;
    return at(q, front ? mix(0.342, 0.602, v) + 0.019 * q * q : mix(0.314, 0.447, v), 0.007);
  };
  body.patch(dark, 32, 14, grille, front);
  if (front) {
    for (const edge of [0, 1]) {
      body.trim(chrome, 0.005, (t: number): Point => grille(t, edge));
      body.trim(chrome, 0.005, (t: number): Point => grille(edge, t), 10);
    }
    for (let i = 1; i < 27; i++) {
      body.trim(dark, 0.008, (t: number): Point => {
        const p = grille(i / 27, t);
        p[0] += 0.01;
        return p;
      }, 8);
    }
    for (const v of [0.24, 0.49, 0.74]) {
      body.trim(chrome, 0.003, (t: number): Point => {
        const p = grille(t, v);
        p[0] += 0.012;
        return p;
      });
    }
  } else {
    body.patch(dark, 36, 3, (u: number, v: number): Point => at(1.86 * u - 0.93, 0.814 + v * 0.071, 0.006));
    body.trim(red, 0.009, (t: number): Point => at(1.88 * t - 0.94, 0.864, 0.012), 32);
    body.trim(paint, 0.016, (t: number): Point => deck(dir, 1.97 * t - 0.985, 0.942), 28);
  }
  for (const s of [-1, 1]) {
    body.trim(dark, 0.004, (u: number): Point => deck(dir, s * mix(0.947, 0.823, u), u));
    const light = front ? white : red;
    const lens: Surface = (u: number, v: number): Point => {
      const q = s * mix(front ? 0.34 : 0.46, 0.995, u);
      const y = (front ? 0.661 : 0.805) + u * 0.049;
      const span = 0.027 + 0.078 * Math.sin(pi * u) + 0.018 * u;
      return at(q, y + (v - 0.42) * span, 0.009);
    };
    body.patch(dark, 20, 5, lens);
    for (const v of [0.21, 0.79]) {
      body.trim(light, v > 0.5 ? 0.009 : 0.005, (t: number): Point => {
        const p = lens(t, v);
        p[0] += dir * 0.009;
        return p;
      });
    }
    for (const t of [0.51, 0.63, 0.75]) {
      body.trim(light, 0.008, (v: number): Point => {
        const p = lens(t - v * 0.021, mix(0.34, 0.68, v));
        p[0] += dir * 0.011;
        return p;
      }, 4);
    }
    const brow: Surface = (u: number, v: number): Point => {
      const x = dir * (2.27 - u * (front ? 0.235 : 0.332));
      const y = (front ? 0.714 : 0.858) + u * 0.077 + (v - 0.5) * 0.046 * (1 - u * 0.96);
      return [x, y, s * (width(x, y) + 0.005)];
    };
    body.patch(dark, 12, 2, brow);
    body.trim(light, 0.006, (t: number): Point => brow(t, 0.84), 12);
    if (front) {
      const air: Surface = (u: number, v: number): Point =>
        at(s * mix(0.707 - 0.064 * v, 0.934 + 0.016 * v, u), 0.356 + v * (0.19 + 0.038 * u), 0.008);
      body.patch(dark, 8, 7, air);
      for (const v of [0.22, 0.5, 0.78]) {
        body.trim(chrome, 0.005, (t: number): Point => air(t, v), 8);
      }
      body.trim(chrome, 0.007, (t: number): Point => at(s * t * 0.101, 0.674 + 0.035 * t, 0.005), 6);
      body.trim(dark, 0.005, (t: number): Point =>
        at(s * mix(0.009, 0.343, t), 0.668 - t * 0.017, 0.003), 8);
    } else {
      body.trim(red, 0.011, (t: number): Point => at(s * (0.711 + 0.204 * t), 0.501, 0.005), 8);
      body.trim(chrome, 0.008, (t: number): Point =>
        at(s * (0.678 + 0.124 * Math.cos(t * 2 * pi)), 0.375 + 0.043 * Math.sin(t * 2 * pi), 0.012));
    }
  }
}

function accessories(fabric: Fabric, target: T.Group, skin: Skin, m: Finishes, s: number, front: boolean): void {
  const batch = fabric.batch(target);
  const local = (p: Point): Point =>
    [p[0] - target.position.x, p[1] - target.position.y, p[2] - target.position.z];
  const x = front ? -0.036 : -0.979;
  const y = belt(x) - 0.139;
  const [a, b, c] = local(side(x, y, s));
  batch.ball(a, b, c, 0.12, 0.024, 0.007, m.dark, 16);
  batch.round(a, b, c + s * 0.007, 0.166, 0.022, 0.013, 0.006, m.chrome);
  if (front) {
    batch.pipe(local([0.808, 0.984, 0.836 * s]), local([0.743, 1.044, s * 0.98]), 0.026, m.dark, 12);
    batch.ball(...local([0.726, 1.046, s * 1.005]), 0.089, 0.061, 0.112, m.dark, 20);
    batch.ball(...local([0.665, 1.05, s * 1.014]), 0.038, 0.046, 0.087, m.chrome, 20, 0, s * 0.13);
    const mirror: Surface = (u: number, v: number): Point => {
      const angle = u * 2 * pi;
      const r = Math.cos(v * 0.495 * pi);
      return [0.726 + 0.093 * r * Math.cos(angle), 1.055 + 0.058 * Math.sin(v * pi / 2),
        s * (1.005 + 0.116 * r * Math.sin(angle))];
    };
    skin.patch(m.paint, 24, 9, mirror, s > 0);
    skin.trim(m.white, 0.0035, (t: number): Point => mirror(t * 0.31, 0.015), 12);
  }
  batch.flush();
}

export function buildBody(fabric: Fabric, bare: boolean): CarBody {
  const shell = new T.Group();
  const door = new T.Group();
  door.position.copy(hinge);
  const paint = new T.MeshPhysicalMaterial({
    color: bare ? 0xbec8ca : 0x12574e,
    metalness: bare ? 0.72 : 0.56,
    roughness: bare ? 0.36 : 0.246,
    clearcoat: bare ? 0 : 1,
    clearcoatRoughness: 0.128,
    side: T.DoubleSide,
  });
  const m: Finishes = {
    paint,
    bare,
    dark: new T.MeshStandardMaterial({ color: 0x10191e, metalness: 0.44, roughness: 0.366, side: T.DoubleSide }),
    chrome: new T.MeshStandardMaterial({ color: 0xaebdc1, metalness: 0.83, roughness: 0.232, side: T.DoubleSide }),
    glass: new T.MeshPhysicalMaterial({
      color: 0x244450, metalness: 0.21, roughness: 0.126, clearcoat: 0.94,
      transparent: true, opacity: 0.47, depthWrite: false, side: T.DoubleSide,
    }),
    white: new T.MeshBasicMaterial({ color: new T.Color(0xc8efff).multiplyScalar(2.36), side: T.DoubleSide }),
    red: new T.MeshBasicMaterial({ color: new T.Color(0xff1812).multiplyScalar(2.24), side: T.DoubleSide }),
  };
  const body = new Skin();
  const leaf = new Skin();
  for (const s of [-1, 1]) {
    buildSide(body, leaf, m, s);
    noseAndTail(body, m, s);
    if (bare) continue;
    accessories(fabric, shell, body, m, s, false);
    accessories(fabric, s > 0 ? door : shell, s > 0 ? leaf : body, m, s, true);
  }
  cabin(body, leaf, m);
  body.finish(shell);
  leaf.finish(door);
  return { shell, door, paint };
}
