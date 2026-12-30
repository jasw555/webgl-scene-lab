import { Cartesian3, Matrix4, type Viewer } from "cesium";
import { advect, eye, inside, interpolate, type Location } from "./field";

interface Particle extends Location {
  x: number;
  y: number;
  life: number;
}

export interface Trails {
  refresh: (grid: Float32Array, hour: number) => void;
  draw: (seconds: number) => void;
  dispose: () => void;
}

// 用 Cesium 的公开相机矩阵投影 WGS84 曲面。背向相机的椭球面直接剔除，避免在地球另一面看到风迹。
export function createTrails(viewer: Viewer): Trails {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器无法绘制风迹。");
  const context = ctx;
  viewer.container.appendChild(canvas);
  const particles: Particle[] = [];
  const current = new Matrix4(), transform = new Matrix4();
  const world = new Cartesian3();
  const vector = { east: 0, north: 0 };
  const { camera, scene } = viewer;
  let field: Float32Array = new Float32Array();
  let center = eye(12);
  let dirty = true;
  let width = 0, height = 0;

  function project(p: Particle): void {
    Cartesian3.fromDegrees(p.lon, p.lat, 0, scene.globe.ellipsoid, world);
    const { x, y, z } = world;
    const w = transform[3] * x + transform[7] * y + transform[11] * z + transform[15];
    const c = camera.positionWC;
    if (w <= 0 || (c.x - x) * x + (c.y - y) * y + (c.z - z) * z * 1.00674 <= 0) {
      p.x = NaN;
      return;
    }
    p.x = width * .5 * (1 + (transform[0] * x + transform[4] * y + transform[8] * z + transform[12]) / w);
    p.y = height * .5 * (1 - (transform[1] * x + transform[5] * y + transform[9] * z + transform[13]) / w);
  }

  function seed(p: Particle): void {
    // 外围铺满区域，中心附近加密以显出眼墙及螺旋雨带。
    const angle = Math.random() * 2 * Math.PI;
    const radius = Math.sqrt(Math.random()) * (Math.random() < .32 ? 4 + Math.random() * 7 : 25);
    p.lon = center.lon + Math.cos(angle) * radius;
    p.lat = center.lat + Math.sin(angle) * radius * .92;
    p.life = .35 + Math.random() * 3.8;
    project(p);
  }

  function advance(seconds: number): void {
    context.beginPath();
    for (const p of particles) {
      p.life -= seconds;
      if (p.life <= 0 || !interpolate(field, p.lon, p.lat, vector)) { seed(p); continue; }
      const x = p.x, y = p.y;
      advect(p, vector, seconds);
      if (!inside(p.lon, p.lat)) { seed(p); continue; }
      project(p);
      if (x > -24 && x < width + 24 && y > -24 && y < height + 24 && Number.isFinite(p.x)) {
        context.moveTo(x, y);
        context.lineTo(p.x, p.y);
      }
    }
    context.strokeStyle = "rgba(228,255,255,.68)";
    context.stroke();
  }

  function draw(seconds: number): void {
    if (!field.length) return;
    const resized = width !== viewer.canvas.clientWidth || height !== viewer.canvas.clientHeight;
    if (resized) {
      width = viewer.canvas.clientWidth;
      height = viewer.canvas.clientHeight;
      const scale = Math.min(1.6, window.devicePixelRatio);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.lineWidth = width < 600 ? .85 : 1.05;
      context.lineCap = "round";
      const count = Math.min(14200, Math.max(4700, Math.round(width * height / 75)));
      particles.length = Math.min(count, particles.length);
      while (particles.length < count) particles.push({ lon: 0, lat: 0, x: 0, y: 0, life: 0 });
    }
    Matrix4.multiply(camera.frustum.projectionMatrix, camera.viewMatrix, current);
    if (dirty || resized || !Matrix4.equals(current, transform)) {
      Matrix4.clone(current, transform);
      context.clearRect(0, 0, width, height);
      if (dirty || resized) particles.forEach(seed);
      else particles.forEach(project);
      // 首屏和减弱动态模式直接绘出短流线。相机操作时只重投影，不能额外推进粒子时间。
      const copy: Particle = { lon: 0, lat: 0, x: 0, y: 0, life: 0 };
      context.beginPath();
      for (const p of particles) {
        if (!(p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height)) continue;
        if (!interpolate(field, p.lon, p.lat, vector)) continue;
        copy.lon = p.lon; copy.lat = p.lat;
        advect(copy, vector, -.23);
        project(copy);
        if (!Number.isFinite(copy.x)) continue;
        context.moveTo(copy.x, copy.y);
        context.lineTo(p.x, p.y);
      }
      context.strokeStyle = "rgba(225,251,255,.44)";
      context.stroke();
      dirty = false;
      return;
    }
    if (seconds <= 0) return;
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = "rgba(0,0,0," + Math.exp(-4.5 * seconds) + ")";
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";
    advance(seconds);
  }

  const unsubscribe = scene.postRender.addEventListener((): void => draw(0));
  return {
    refresh(grid: Float32Array, hour: number): void { field = grid; center = eye(hour); dirty = true; },
    draw,
    dispose(): void { unsubscribe(); canvas.remove(); particles.length = 0; },
  };
}
