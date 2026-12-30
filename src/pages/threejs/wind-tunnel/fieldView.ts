import * as T from "three";
import { DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { configureRenderer } from "@/shared/threejs/renderer";
import { disposeScene } from "@/shared/threejs/effects/disposeScene";
import { height, profiles, width, type Profile, type TunnelFlow } from "./flow";

export const fields = {
  speed: { name: "流速", low: "慢", high: "快", colors: ["#24114f", "#2e2688", "#164fa4", "#077d9e", "#12cfbc", "#ffe28d", "#f26439"] },
  pressure: { name: "压力", low: "低压", high: "高压", colors: ["#6732dc", "#1aaadb", "#122543", "#da6357", "#ffe3a6"] },
  curl: { name: "涡量", low: "顺时针", high: "逆时针", colors: ["#8af8fc", "#087ecf", "#081832", "#ee6232", "#ffdd86"] },
};
export type Field = keyof typeof fields;

function makeRamp(colors: string[]): Uint8Array {
  const rgb = colors.map((color: string): T.Color => new T.Color(color).convertLinearToSRGB());
  const ramp = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const x = (rgb.length - 1) * i / 255;
    const j = Math.min(Math.floor(x), rgb.length - 2);
    const color = rgb[j].clone().lerp(rgb[j + 1], x - j);
    ramp.set([color.r * 255, color.g * 255, color.b * 255], i * 3);
  }
  return ramp;
}

const ramps = {
  speed: makeRamp(fields.speed.colors),
  pressure: makeRamp(fields.pressure.colors),
  curl: makeRamp(fields.curl.colors),
};

function paint(flow: TunnelFlow, mode: Field, pixels: Uint8Array): void {
  const { u, v, pressure, inlet } = flow;
  const ramp = ramps[mode];
  for (let n = 0; n < u.length; n++) {
    let value: number;
    if (mode === "speed") {
      value = Math.sqrt(u[n] ** 2 + v[n] ** 2) / (2.15 * inlet);
    } else if (mode === "pressure") {
      value = 0.5 + pressure[n] / (3 * inlet ** 2);
    } else {
      const inside = n >= width && n < u.length - width && n % width > 0 && n % width < width - 1;
      const rotation = inside ? v[n + 1] - v[n - 1] - u[n + width] + u[n - width] : 0;
      value = 0.5 + rotation * 1.4 / inlet;
    }
    const index = 3 * Math.round(255 * Math.max(0, Math.min(1, value)));
    pixels[4 * n] = ramp[index];
    pixels[4 * n + 1] = ramp[index + 1];
    pixels[4 * n + 2] = ramp[index + 2];
    pixels[4 * n + 3] = 255;
  }
}

// 对当前速度场反向积分绘制短流线。停帧或切换色标时不会积累残影。
function streamlines(scene: T.Scene): (flow: TunnelFlow, steps: number, visible: boolean) => void {
  const count = 1100, segments = 12;
  const coords = new T.BufferAttribute(new Float32Array(count * segments * 6), 3).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(count * segments * 8), 4);
  const seeds = new Float32Array(2 * count);
  for (let i = 0; i < count; i++) {
    seeds[2 * i] = ((i * 0.75487767) % 1) * width;
    seeds[2 * i + 1] = ((i * 0.56984029) % 1) * height;
  }
  for (let i = 0; i < colors.count; i++) {
    const depth = (i % (2 * segments) + 1) >> 1;
    colors.setXYZW(i, 0.8, 0.96, 1, 0.72 * (1 - depth / segments) ** 1.6);
  }
  const geometry = new T.BufferGeometry().setAttribute("position", coords).setAttribute("color", colors);
  const lines = new T.LineSegments(geometry, new T.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  lines.frustumCulled = false;
  scene.add(lines);
  return (flow: TunnelFlow, steps: number, visible: boolean): void => {
    lines.visible = visible;
    if (!visible) return;
    const { u, v, solid } = flow;
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      let x = seeds[i * 2], y = seeds[i * 2 + 1];
      const index = Math.floor(y) * width + Math.floor(x);
      x += steps * u[index];
      y += steps * v[index];
      if (x >= width || x < 0 || y >= height || y < 0 || solid[index]) {
        x = 0.1;
        y = (seeds[i * 2 + 1] + 33.37) % height;
      }
      seeds[i * 2] = x;
      seeds[i * 2 + 1] = y;
      for (let j = 0; j < segments; j++) {
        const n = Math.floor(y) * width + Math.floor(x);
        if (x < 0 || y < 0 || x >= width || y >= height || solid[n]) break;
        const dx = u[n] * 9, dy = v[n] * 9;
        coords.setXYZ(cursor++, x, y, 0.1);
        coords.setXYZ(cursor++, x -= dx, y -= dy, 0.1);
      }
    }
    geometry.setDrawRange(0, cursor);
    coords.needsUpdate = true;
  };
}

function obstacle(id: Profile): T.Group {
  const { rx, ry, power } = profiles[id];
  const shape = new T.Shape();
  const scale = (s: number): number => Math.sign(s) * Math.abs(s) ** (2 / power);
  for (let i = 0; i < 96; i++) {
    const a = i * Math.PI / 48;
    const x = rx * scale(Math.cos(a)), y = ry * scale(Math.sin(a));
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const group = new T.Group();
  const block = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: true, bevelSegments: 4, bevelThickness: 0.7, bevelSize: 0.7 });
  const rim = new T.Mesh(block, new T.MeshPhongMaterial({ color: 0xcad8e1, shininess: 60 }));
  const plate = new T.Mesh(block, new T.MeshPhongMaterial({ color: 0x283d54, shininess: 20 }));
  plate.scale.set(1 - 1.4 / rx, 1 - 1.4 / ry, 1);
  plate.position.z = 1;
  const screw = new T.Mesh(new T.CylinderGeometry(0.47, 0.48, 0.3, 6), new T.MeshPhongMaterial({ color: 0xbccfdc }));
  screw.rotation.x = Math.PI / 2;
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
    const bolt = screw.clone();
    bolt.position.set(dx * (rx - 2) * 0.62, dy * (ry - 2) * 0.62, 2.8);
    group.add(bolt);
  }
  group.add(rim, plate);
  return group;
}

export interface TunnelView {
  draw: (mode: Field, traces: boolean, steps: number) => void;
  dispose: () => void;
}

export function createView(canvas: HTMLCanvasElement, flow: TunnelFlow): TunnelView {
  const renderer = new T.WebGLRenderer({ ...DEFAULT_CANVAS_GL, canvas });
  configureRenderer(renderer);
  const camera = new T.OrthographicCamera(0, width, height, 0, 0.1, 30);
  camera.position.z = 18;
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xffffff, 2.5);
  key.position.set(-5, 7, 4);
  const pixels = new Uint8Array(width * height * 4);
  const map = new T.DataTexture(pixels, width, height);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = map.minFilter = T.LinearFilter;
  const surface = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }));
  surface.position.set(width / 2, height / 2, 0);
  const obstacles = { cylinder: obstacle("cylinder"), pier: obstacle("pier"), ellipse: obstacle("ellipse") };
  scene.add(surface, key, new T.AmbientLight(0xf2f9ff, 1.4), ...Object.values(obstacles));
  const trace = streamlines(scene);
  const resize = (): void => {
    renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    renderer.render(scene, camera);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return {
    draw(mode: Field, traces: boolean, steps: number): void {
      paint(flow, mode, pixels);
      map.needsUpdate = true;
      for (const [id, body] of Object.entries(obstacles)) body.visible = id === flow.profile;
      obstacles[flow.profile].position.set(flow.x, flow.y, 1);
      trace(flow, steps, traces);
      renderer.render(scene, camera);
    },
    dispose(): void {
      observer.disconnect();
      disposeScene(scene);
      renderer.dispose();
    },
  };
}
