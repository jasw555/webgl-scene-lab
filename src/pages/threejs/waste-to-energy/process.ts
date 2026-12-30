import { CatmullRomCurve3, Vector3, type Vector3Tuple } from "three";
import { mod, ramp, smooth } from "../../../shared/threejs/effects/math.ts";
import type { Pose } from "../../../shared/threejs/lab/types.ts";

export const period = 20;
export const pitX = -11.6;
export const hopperX = -6.9;
export const highHook = 6.9;

export function grabPose(time: number): { x: number; y: number; spread: number; loadY: number; filled: boolean } {
  const t = mod(time, period);
  const traverse = ramp(6.6, 10.8, t) - ramp(13.6, 18.7, t);
  const lower = ramp(.5, 3.3, t) - ramp(4.1, 6.6, t);
  const y = highHook - lower * 4.36;
  const release = smooth(11.4, 12.2, t);
  // 抓爪完全离开料斗后才回程。卸料用绝对时间解算，倒带时不会残留上一批垃圾。
  const falling = Math.max(0, t - 11.85);
  return {
    x: pitX + (hopperX - pitX) * traverse,
    y, spread: 1 - smooth(3.1, 4.1, t) + release,
    loadY: y - .97 - 4.9 * falling * falling,
    filled: t >= 3.65 && t < 12.7,
  };
}

// 发电支路从汽包到汽轮机，烟气支路经反应塔、布袋除尘器和引风机到烟囱。
export const steam: Vector3Tuple[] = [
  [-.4, 8.92, -.35], [-.4, 9.95, -.35], [-.4, 9.95, 2.45],
  [-.4, 9.42, 2.9], [-.4, 3.72, 2.9], [.2, 3.35, 2.9],
  [2.5, 3.35, 2.9], [2.5, 3.35, 3.45], [2.5, 2.05, 3.45],
];
export const gas: Vector3Tuple[] = [
  [.85, 6.48, -1.72], [2.46, 6.48, -1.72], [2.46, 6.48, -2.95],
  [2.46, 7.12, -2.95], [4.32, 7.12, -2.95], [4.32, 2.52, -2.95],
  [6.08, 2.52, -2.95], [6.08, 4.24, -2.95], [8.22, 4.24, -2.95],
  [8.22, 5.57, -2.95], [10.82, 5.57, -2.95], [10.82, 1.64, -2.95],
  [12.87, 1.64, -2.95], [12.87, 11.67, -2.95],
];
export const water: Vector3Tuple[] = [
  [4.8, 1.67, 3.45], [4.8, .23, 3.45], [4.8, .23, 5.03],
  [-1.2, .23, 5.03], [-1.2, .23, 1.42], [-1.2, 3.6, 1.42], [-1.2, 3.6, 0],
];

export function processCurve(points: Vector3Tuple[]): CatmullRomCurve3 {
  return new CatmullRomCurve3(points.map((p: Vector3Tuple): Vector3 => new Vector3(...p)), false, "catmullrom", .18);
}

const steamRoute = processCurve(steam);
const gasRoute = processCurve(gas);
const cursor = new Vector3();

// 前 16 秒沿管线推进，最后 4 秒抬升回到锅炉，首尾保持同一注视点和朝向。
export function followPose(time: number, isGas: boolean): Pose {
  const t = mod(time, period);
  const curve = isGas ? gasRoute : steamRoute;
  const progress = smooth(0, isGas ? 16 : 11, t);
  curve.getPointAt(progress, cursor);
  const transfer = isGas ? 0 : smooth(10.9, 15.9, t);
  const back = smooth(16, period, t);
  cursor.x += transfer * 5.9;
  cursor.lerp(curve.points[0], back);
  const lift = Math.sin(back * Math.PI);
  return [cursor.x, cursor.y, cursor.z, isGas ? .47 : -.23 + transfer * .52 * (1 - back),
    (isGas ? .58 : .35) + lift * .35, (isGas ? 13.6 : 10.8) + lift * 10, 39];
}

// 斜向俯看让汽轮机和后排除尘设备错开。窄屏按实际画布宽高比补偿共享相机的视场上限。
export function overview(aspect: number): Pose {
  const fit = Math.max(1, Math.min(1.96, 1.18 / aspect));
  const radius = Math.max(35, 17.8 / (Math.tan(Math.PI / 10) * fit * aspect));
  return [0, 4.1, 0, .2, .4, radius, 36];
}
