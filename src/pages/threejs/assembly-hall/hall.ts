import * as T from 'three';
import { canvasMap, lit, mesh, metal, mount, type Fabric } from '../../../shared/threejs/effects/fabric.ts';
import { seed } from '../../../shared/threejs/effects/math.ts';

type Batch = ReturnType<Fabric['batch']>;

interface Station {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface Hall {
  lift: T.Group;
  pallet: T.Group;
}

const lines = [0, 8.8];
const stations: Station[] = [
  { id: 'D01', name: 'DOOR FIT', x: -9, z: 0 },
  { id: 'M01', name: 'CHASSIS', x: 0, z: 0 },
  { id: 'Q01', name: 'INSPECTION', x: 9, z: 0 },
  { id: 'W01', name: 'WELD', x: -9, z: 8.8 },
  { id: 'P01', name: 'PAINT', x: 0, z: 8.8 },
];

const steel = 0xa6b2b6;
const frame = 0x687a7d;
const ivory = 0xe6e7df;
const enamel = 0x35585b;
const charcoal = 0x253339;
const rubber = 0x141c20;
const safety = 0xffbd26;
const halfPi = Math.PI / 2;
const sides = [-1, 1];
const gauge = 1.16;

// 地坪贴图直接按米绘制，轨脚阴影与道床共用同一轨距和横向节距。
function floorFinish(): T.CanvasTexture {
  const random = seed(411);
  return canvasMap(3072, 1408, (g: CanvasRenderingContext2D, w: number, h: number): void => {
    g.scale(w / 72, h / 33);
    g.translate(36, 13);
    g.fillStyle = '#a7afad';
    g.fillRect(-36, -13, 72, 33);
    for (let i = -12; i < 12; i++) {
      for (let j = -5; j < 7; j++) {
        const x = i * 3;
        const z = 3 * j - 0.1;
        g.fillStyle = 'rgba(40, 49, 50, ' + random() * 0.065 + ')';
        g.fillRect(x, z, 3, 3);
        g.lineWidth = 0.014;
        g.strokeStyle = '#747f7f';
        g.strokeRect(x, z, 3, 3);
      }
    }
    for (const z of [-4.4, 4.4, 13.2]) {
      g.fillStyle = '#718f89';
      g.fillRect(-36, z - 0.54, 72, 1.08);
      for (const s of sides) {
        g.fillStyle = '#ede9cf';
        g.fillRect(-36, z + s * 0.54 - 0.022, 72, 0.044);
        g.fillStyle = '#f3c252';
        g.fillRect(-36, z + s * 0.69 - 0.04, 72, 0.08);
      }
      for (let x = -33; x < 36; x += 6) {
        g.fillStyle = '#dae0d9';
        g.fillRect(x - 0.41, z - 0.035, 0.59, 0.07);
        g.beginPath();
        g.moveTo(x + 0.41, z);
        g.lineTo(x + 0.1, z - 0.16);
        g.lineTo(x + 0.1, z + 0.16);
        g.fill();
      }
    }
    for (const { x, z } of stations) {
      for (const s of sides) {
        const az = z + s * 3.47;
        g.fillStyle = '#293235';
        g.fillRect(x - 3.45, az - 0.095, 6.9, 0.19);
        g.fillStyle = '#f9c53a';
        for (let i = 0; i < 19; i++) {
          const ax = x - 3.44 + i * 0.36;
          g.beginPath();
          g.moveTo(ax, az - 0.095);
          g.lineTo(ax + 0.17, az - 0.095);
          g.lineTo(ax + 0.35, az + 0.095);
          g.lineTo(ax + 0.18, az + 0.095);
          g.fill();
        }
        g.fillRect(x - 3.47, z + s * 2.55 - 0.98, 0.062, 1.96);
        g.fillRect(x + 3.41, z + s * 2.55 - 0.98, 0.062, 1.96);
      }
    }
    floorShadows(g);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = i % 2 ? 'rgba(30,45,48,.09)' : 'rgba(248,248,247,.15)';
      g.fillRect(random() * 72 - 36, random() * 33 - 13, 0.015 + random() * 0.1, 0.018);
    }
  });
}

function floorShadows(g: CanvasRenderingContext2D): void {
  for (const line of lines) {
    for (const s of sides) {
      const z = line + s * gauge;
      const strip = g.createLinearGradient(0, z - 0.94, 0, z + 0.94);
      strip.addColorStop(0, 'rgba(23,30,34,0)');
      strip.addColorStop(0.38, 'rgba(23,30,34,.33)');
      strip.addColorStop(0.5, 'rgba(23,30,34,.47)');
      strip.addColorStop(0.62, 'rgba(23,30,34,.33)');
      strip.addColorStop(1, 'rgba(23,30,34,0)');
      g.fillStyle = strip;
      g.fillRect(-36, z - 0.94, 72, 1.88);
      for (let x = -35; x <= 35; x += 2) {
        const shadow = g.createRadialGradient(x, z, 0.12, x, z, 0.59);
        shadow.addColorStop(0, 'rgba(19,29,30,.72)');
        shadow.addColorStop(1, 'rgba(19,29,30,0)');
        g.fillStyle = shadow;
        g.fillRect(x - 0.6, z - 0.6, 1.2, 1.2);
      }
    }
  }
  for (const z of [-12.9, -8.3, 16.4, 19.9]) {
    const shade = g.createLinearGradient(0, z - 1.7, 0, z + 1.7);
    shade.addColorStop(0, 'rgba(13,21,24,0)');
    shade.addColorStop(0.5, 'rgba(13,21,24,.55)');
    shade.addColorStop(1, 'rgba(13,21,24,0)');
    g.fillStyle = shade;
    g.fillRect(-36, z - 1.7, 72, 3.4);
  }
}

// 仅求镜面射线与灯带、窗带的交点，用粗糙度模糊边缘，无需另渲染一遍车间。
function polishedFloor(root: T.Group): void {
  const finish = metal(0xffffff, 0.14, 0.37, { map: floorFinish() });
  finish.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms): void => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec2 floorXZ = vec2(vMapUv.x*72.0-36.0, 20.0-vMapUv.y*33.0);
      vec2 slope = (floorXZ-cameraPosition.xz)/max(0.2,cameraPosition.y);
      vec2 lampHit = floorXZ+slope*6.45;
      vec2 gap = abs(mod(lampHit+vec2(0.0,9.2),vec2(6.0,4.4))-vec2(3.0,2.2));
      float blur = 1.25*roughnessFactor+min(0.6,length(slope)*0.1);
      float strip = 1.0-smoothstep(2.1-blur,2.1+blur,gap.x);
      strip *= exp(-gap.y*gap.y/(blur*blur));
      strip *= 1.0-smoothstep(34.0,36.0,abs(lampHit.x));
      strip *= 1.0-smoothstep(11.0,13.2,abs(lampHit.y-4.0));
      float wallZ = mix(-13.0,20.0,step(0.0,slope.y));
      float hitY = abs(wallZ-floorXZ.y)/max(abs(slope.y),0.001);
      float hitX = floorXZ.x+slope.x*hitY;
      float skylight = smoothstep(3.2,5.2,hitY)*(1.0-smoothstep(7.8,9.2,hitY));
      skylight *= 1.0-smoothstep(33.0,36.0,abs(hitX));
      outgoingLight += diffuseColor.rgb*(vec3(.25,.28,.30)*strip+vec3(.24,.31,.36)*skylight);
      #include <opaque_fragment>`,
    );
  };
  const floor = mesh(root, new T.PlaneGeometry(72, 33), finish, 0, 0, 3.5, false);
  floor.rotation.x = -halfPi;
}

function glazing(): T.MeshBasicMaterial {
  const map = canvasMap(128, 256, (g: CanvasRenderingContext2D, w: number, h: number): void => {
    const tint = g.createLinearGradient(0, 0, 0, h);
    tint.addColorStop(0, '#ecf9ff');
    tint.addColorStop(0.6, '#d8e7ed');
    tint.addColorStop(1, '#a6b8c1');
    g.fillStyle = tint;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.1)';
    for (let i = 0; i < w; i += 5) g.fillRect(i, 0, 2, h);
  });
  return new T.MeshBasicMaterial({ map, color: new T.Color(0xffffff).multiplyScalar(1.55) });
}

function enclosure(b: Batch, glass: T.Material): void {
  for (const z of [-13, 20]) {
    const d = z < 0 ? 1 : -1;
    b.box(0, 2.05, z, 72, 4.1, 0.17, 0xb8c1c3);
    b.box(0, 0.47, z + d * 0.11, 72, 0.94, 0.1, frame);
    b.box(0, 1.06, z + d * 0.11, 72, 0.055, 0.1, safety);
    b.box(0, 6.07, z, 72, 4.02, 0.14, glass);
    b.box(0, 8.87, z, 72, 1.58, 0.16, 0xb9c2c5);
    for (const h of [4.05, 6.18, 8.07]) b.box(0, h, z + 0.07 * d, 72, 0.094, 0.14, frame);
    for (let x = -36; x <= 36; x += 1.5) {
      b.box(x, 6.06, z + 0.07 * d, 0.052, 4, 0.15, frame);
      b.box(x, 2.57, z + 0.09 * d, 0.028, 2.91, 0.04, 0x9fa9ab);
      if (x % 6 !== 0) continue;
      b.box(x, 4.8, z + d * 0.27, 0.17, 9.6, 0.36, frame);
      b.box(x, 4.8, z + d * 0.44, 0.38, 9.6, 0.06, steel);
      b.box(x, 0.64, z + d * 0.33, 0.51, 1.28, 0.47, safety);
      for (const h of [0.2, 0.87]) b.box(x, h, z + d * 0.33, 0.53, 0.14, 0.49, charcoal);
    }
  }
  for (const x of [-36, 36]) {
    const d = x < 0 ? 1 : -1;
    b.box(x, 4.8, 3.5, 0.19, 9.6, 33, 0xb5bfc3);
    b.box(x + d * 0.1, 6.96, 3.5, 0.12, 2.43, 33, glass);
    for (let z = -13; z <= 20; z += 1.5) b.box(x + d * 0.19, 6.96, z, 0.08, 2.48, 0.076, frame);
    for (const z of lines) {
      b.box(x + d * 0.2, 2.4, z, 0.19, 4.8, 5.42, frame);
      b.box(x + d * 0.31, 2.26, z, 0.1, 4.52, 4.97, 0x24343c);
      b.box(x + d * 0.39, 4.67, z, 0.34, 0.53, 5.52, steel);
      for (const s of sides) {
        b.box(x + d * 0.37, 2.3, z + s * 2.53, 0.27, 4.6, 0.12, safety);
        b.box(x + d * 0.43, 0.62, z + s * 2.83, 0.43, 1.24, 0.28, safety);
      }
      for (let i = 0; i < 9; i++)
        b.box(x + d * 0.37, 2.94 + i * 0.17, z, 0.08, 0.15, 4.93, 0x788789);
    }
  }
}

function roof(root: T.Group, b: Batch, glass: T.Material): void {
  const ceiling = mesh(root, new T.PlaneGeometry(72, 33), metal(0xc4cccd, 0.12), 0, 9.6, 3.5, false);
  ceiling.rotation.x = halfPi;
  for (let x = -36; x <= 36; x += 6) {
    for (const y of [8.36, 9.43]) {
      b.box(x, y, 3.5, 0.21, 0.14, 33, frame);
      b.box(x, y - 0.072, 3.5, 0.28, 0.048, 33, steel);
    }
    for (let i = 0; i < 22; i++) {
      const z = -13 + 1.5 * i;
      b.pipe([x, i % 2 ? 9.4 : 8.36, z], [x, i % 2 ? 8.36 : 9.4, z + 1.5], 0.054, frame);
      b.box(x, i % 2 ? 9.33 : 8.47, z, 0.145, 0.24, 0.24, 0x869397);
    }
  }
  const diffuser = lit(0xfffaf2, 2.25);
  for (let row = 0; row < 6; row++) {
    const z = -7 + 4.4 * row;
    b.box(0, 8.14, z, 72, 0.31, 0.21, frame);
    b.box(0, 9.52, z, 72, 0.1, 1.45, glass);
    for (let x = -33; x < 36; x += 6) {
      b.box(x, 6.58, z, 4.44, 0.14, 0.39, 0x78878d);
      for (const d of sides) {
        b.box(x + d * 1.79, 7.33, z, 0.021, 1.38, 0.021, charcoal);
        b.box(x, 6.46, z + d * 0.086, 4.29, 0.09, 0.106, diffuser);
        b.box(x + d * 1.5, 9.42, z, 0.054, 0.16, 1.62, frame);
      }
    }
  }
}

// 新风管、消防水管、压缩空气管和桥架各自沿生产线布置。
function utilities(b: Batch): void {
  for (const z of [-10.7, -5.4, 3.4, 12.5, 17.8]) {
    b.box(0, 7.16, z, 72, 0.68, 1.22, 0xb2babc);
    b.box(0, 6.21, z + 0.46, 72, 0.11, 0.35, charcoal);
    for (const s of sides) {
      b.pipe([-36, 5.66 + s * 0.135, z], [36, 5.66 + s * 0.135, z], 0.084, s > 0 ? 0xbc4e40 : 0x478e86);
    }
    for (let x = -35; x < 36; x += 2) {
      b.box(x, 7.16, z, 0.052, 0.72, 1.25, frame);
      if ((x + 35) % 4 !== 0) continue;
      for (const d of sides) {
        b.box(x, 6.85, z + d * 0.65, 0.033, 3.05, 0.033, frame);
        b.disc(x, 5.66 + d * 0.135, z, 0.104, 0.12, steel, 10, 0, 0, halfPi);
      }
      b.box(x, 5.37, z, 0.076, 0.074, 1.38, frame);
      b.box(x + 0.97, 6.815, z, 0.91, 0.048, 0.79, charcoal);
      for (let i = -4; i <= 4; i++) b.box(x + 0.97 + i * 0.094, 6.78, z, 0.047, 0.041, 0.76, steel);
    }
  }
}

function placard(station: Station): T.MeshBasicMaterial {
  const map = canvasMap(1024, 256, (c: CanvasRenderingContext2D, w: number, h: number): void => {
    c.fillStyle = '#f6f5eb';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffc223';
    c.fillRect(0, 0, 28, h);
    c.fillStyle = '#17262b';
    c.textBaseline = 'middle';
    c.font = 'bold 140px Arial, sans-serif';
    c.fillText(station.id, 67, 139, 280);
    c.fillRect(392, 46, 4, h - 92);
    c.font = 'bold 84px Arial, sans-serif';
    c.fillText(station.name, 440, 136, 543);
  });
  return new T.MeshBasicMaterial({ map });
}

function workstations(root: T.Group, b: Batch): void {
  const face = new T.PlaneGeometry(3.04, 0.76);
  for (const station of stations) {
    const { x, z } = station;
    const rear = z - 3.83;
    const plate = placard(station);
    b.box(x, 4.38, rear, 3.13, 0.85, 0.11, charcoal);
    for (const d of sides) {
      const sign = mesh(root, face, plate, x, 4.38, rear + d * 0.057, false);
      if (d < 0) sign.rotation.y = Math.PI;
      b.box(x + d * 1.12, 5.49, rear, 0.032, 1.46, 0.032, charcoal);
      b.box(x + d * 1.12, 6.21, rear - 0.59, 0.065, 0.076, 1.27, frame);
    }
    // 气动工具卷线悬在工位后沿，留出机械臂的工作半径。
    const px = x + 2.88;
    b.box(px, 6.21, rear - 0.59, 0.18, 0.18, 1.28, frame);
    b.box(px, 6.05, rear, 0.45, 0.21, 0.34, safety);
    b.disc(px, 5.92, rear, 0.093, 0.18, charcoal, 10);
    let start: T.Vector3Tuple = [px + 0.124, 5.88, rear];
    for (let i = 1; i <= 64; i++) {
      const a = i * Math.PI / 4;
      const end: T.Vector3Tuple = [px + 0.124 * Math.cos(a), 5.88 - 0.022 * i, rear + 0.124 * Math.sin(a)];
      b.pipe(start, end, 0.018, safety, 6);
      start = end;
    }
    b.disc(px + 0.124, 4.39, rear, 0.046, 0.19, charcoal, 10);
  }
}

// 两侧的空载返回输送架。所有辊筒和支撑共用圆柱、立方体两组几何。
function conveyor(b: Batch, z: number): void {
  for (const s of sides) {
    b.box(0, 0.91, z + s * 0.51, 70, 0.23, 0.11, enamel);
    b.box(0, 1.04, z + s * 0.51, 70, 0.038, 0.14, steel);
    b.box(0, 3.11, z + s * 0.57, 70, 0.32, 0.18, frame);
    b.box(0, 2.99, z + s * 0.67, 70, 0.068, 0.05, safety);
  }
  for (let i = -115; i <= 115; i++) b.disc(i * 0.3, 1.03, z, 0.062, 0.94, steel, 8, halfPi);
  for (let x = -34; x <= 34; x += 2) {
    for (const d of sides) {
      const zz = z + d * 0.73;
      b.box(x, 0.06, zz, 0.36, 0.12, 0.33, charcoal);
      b.box(x, 0.48, zz, 0.13, 0.92, 0.13, frame);
      b.box(x, 0.78, zz - d * 0.16, 0.16, 0.14, 0.49, steel);
      if (x % 6 !== 0) continue;
      b.box(x, 1.95, zz, 0.16, 2.77, 0.16, steel);
      b.pipe([x, 2.46, zz], [x + 0.62, 2.98, zz], 0.051, frame);
      b.box(x + 1.72, 3.29, zz - d * 0.14, 1.61, 0.32, 0.36, enamel);
      b.box(x + 1.72, 3.29, zz + d * 0.056, 0.32, 0.12, 0.044, ivory);
      b.box(x, 1.26, zz + 0.06 * d, 0.49, 0.61, 0.27, 0xbbc6c7);
      b.box(x, 1.3, zz + 0.206 * d, 0.33, 0.21, 0.043, charcoal);
      b.box(x + 0.12, 1.13, zz + 0.206 * d, 0.061, 0.066, 0.054, safety);
    }
    if (x % 6 === 0) b.box(x, 3.27, z, 0.21, 0.15, 1.65, steel);
  }
}

function tracks(b: Batch, line: number, bright: T.Material): void {
  for (const s of sides) {
    const z = line + s * gauge;
    for (const d of sides) {
      b.box(0, 0.181, z + 0.174 * d, 72, 0.151, 0.052, enamel);
      b.box(0, 0.135, z + 0.174 * d, 72, 0.031, 0.088, steel);
      b.box(0, 0.258, z + 0.174 * d, 72, 0.024, 0.072, bright);
    }
    for (let x = -35; x <= 35; x += 2) {
      b.box(x, 0.028, z, 0.39, 0.056, 0.61, charcoal);
      b.box(x, 0.086, z, 0.25, 0.09, 0.46, frame);
      for (const d of sides) b.disc(x, 0.067, z + d * 0.27, 0.029, 0.029, steel, 6);
    }
    for (let i = -74; i <= 74; i++) {
      const x = i * 0.48;
      b.disc(x, 0.257, z, 0.083, 0.292, bright, 12, halfPi);
      b.disc(x, 0.257, z, 0.045, 0.427, charcoal, 12, halfPi);
      b.disc(x, 0.257, z, 0.021, 0.447, steel, 6, halfPi);
    }
  }
}

function liftTable(root: T.Scene, fabric: Fabric, base: Batch): T.Group {
  const lift = mount(root);
  const table = fabric.batch(lift);
  base.box(0, 0.052, 0, 3.56, 0.103, 1.24, charcoal);
  base.box(0, 0.116, 0, 3.37, 0.057, 1.18, frame);
  // 导套留在地面，活塞杆随工作台平移。行程末端仍有一段活塞杆在导套内。
  for (const x of [-1.28, 1.28]) {
    for (const z of [-0.42, 0.42]) {
      base.disc(x, 0.256, z, 0.131, 0.289, enamel);
      base.disc(x, 0.392, z, 0.148, 0.068, safety);
      base.disc(x, 0.43, z, 0.121, 0.012, rubber);
      table.disc(x, 0.337, z, 0.09, 0.497, steel);
      table.disc(x, 0.546, z, 0.137, 0.056, charcoal);
      table.box(x, 0.698, z, 0.38, 0.044, 0.24, rubber);
    }
    table.box(x, 0.536, 0, 0.23, 0.061, 1.18, frame);
  }
  table.box(0, 0.607, 0, 3.4, 0.094, 1.25, enamel);
  table.box(0, 0.666, 0, 3.42, 0.024, 1.25, steel);
  for (const d of sides) {
    table.box(0, 0.572, d * 0.558, 3.34, 0.068, 0.134, safety);
    table.box(d * 1.69, 0.602, 0, 0.058, 0.104, 1.21, safety);
    for (let k = -4; k <= 4; k++)
      table.box(1.72 * d, 0.605, k * 0.124, 0.009, 0.096, 0.054, charcoal, 0.44);
  }
  table.flush();
  return lift;
}

// 随滑橇移动的接触阴影。只覆盖车底，车间与固定轨道的遮蔽已画入地坪。
function contact(pallet: T.Group): void {
  const shadow = canvasMap(256, 128, (g: CanvasRenderingContext2D, w: number, h: number): void => {
    g.scale(w, h);
    const tint = g.createRadialGradient(0.5, 0.5, 0.08, 0.5, 0.5, 0.5);
    tint.addColorStop(0, 'rgba(13,21,25,.54)');
    tint.addColorStop(0.64, 'rgba(13,21,25,.32)');
    tint.addColorStop(1, 'rgba(13,21,25,0)');
    g.fillStyle = tint;
    g.fillRect(0, 0, 1, 1);
  });
  const material = new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false });
  const patch = mesh(pallet, new T.PlaneGeometry(6.7, 3.78), material, 0, 0.005, 0, false);
  patch.rotation.x = -halfPi;
}

function skid(fabric: Fabric): T.Group {
  const pallet = new T.Group();
  const b = fabric.batch(pallet);
  for (const s of sides) {
    const z = s * gauge;
    b.box(0, 0.356, z, 5.32, 0.032, 0.266, charcoal);
    b.box(0, 0.431, z, 5.36, 0.13, 0.318, enamel);
    b.round(0, 0.502, z, 5.41, 0.05, 0.354, 0.012, ivory);
    for (const x of [-2.24, 0, 2.24]) {
      b.box(x, 0.43, z + s * 0.162, 0.63, 0.117, 0.014, safety);
      for (let i = -2; i <= 2; i++)
        b.box(x + i * 0.119, 0.43, z + s * 0.171, 0.059, 0.105, 0.007, charcoal, 0, 0, -0.54);
    }
    // 低位轮胎下缘和承托辊顶面均为 0.58 米。
    for (const x of [-1.42, 1.46]) {
      b.box(x, 0.415, 0.873 * s, 0.68, 0.123, 0.39, frame);
      for (let i = -2; i <= 2; i++) {
        b.disc(x + 0.126 * i, 0.528, 0.83 * s, 0.052, 0.302, steel, 12, halfPi);
        b.disc(x + 0.126 * i, 0.528, 0.83 * s, 0.023, 0.327, charcoal, 12, halfPi);
      }
    }
    // 工装从门槛下侧承托车身，中央留出 1.33 米的贯通槽。
    for (const x of [-0.86, 0.86]) {
      b.disc(x, 0.568, z, 0.119, 0.087, charcoal, 12);
      b.disc(x, 0.703, z, 0.082, 0.243, frame, 12);
      b.disc(x, 0.791, z, 0.098, 0.076, safety, 12);
      b.box(x, 0.835, s * 0.947, 0.157, 0.076, 0.56, safety);
      b.box(x, 0.934, s * 0.855, 0.158, 0.124, 0.162, frame);
      b.box(x, 1.023, s * 0.863, 0.189, 0.056, 0.178, rubber);
      b.disc(x, 0.885, z, 0.043, 0.025, steel, 12);
    }
    for (const d of sides) {
      b.box(2.611 * d, 0.457, z, 0.069, 0.148, 0.347, safety);
      for (let i = 0; i < 4; i++) {
        const x = (0.33 + i * 0.676) * d;
        b.disc(x, 0.529, z, 0.023, 0.016, frame, 12);
        b.disc(x, 0.432, z + s * 0.177, 0.027, 0.04, steel, 12, halfPi);
      }
    }
  }
  b.flush();
  contact(pallet);
  return pallet;
}

export function buildHall(scene: T.Scene, fabric: Fabric): Hall {
  const root = mount(scene);
  // 外壳和顶棚不参与阴影投射，避免遮断照向工作区的主光。
  const shell = fabric.batch(root, false);
  const glass = glazing();
  polishedFloor(root);
  enclosure(shell, glass);
  roof(root, shell, glass);
  utilities(shell);
  workstations(root, shell);
  conveyor(shell, -8.3);
  conveyor(shell, 16.4);
  shell.flush();

  const equipment = fabric.batch(root);
  const bright = metal(0xb9c3c5, 0.69, 0.28);
  for (const line of lines) tracks(equipment, line, bright);
  const lift = liftTable(scene, fabric, equipment);
  equipment.flush();
  return { lift, pallet: skid(fabric) };
}
