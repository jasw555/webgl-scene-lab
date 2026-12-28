/* SPDX-License-Identifier: MIT */
import type { Point, Pose, Target } from "@/shared/threejs/lab/types";
import type { Hydraulics, Structures } from "./engine/index.js";
import type { Flow } from "./flow";
import type { Group, Mesh } from "three";
import { GATES } from "./engine/site.ts";

function pose([x, y, z]: Point, [a, b, c]: Point, fov: number): Pose {
  const radius = Math.hypot(x - a, y - b, z - c);
  return [a, b, c, Math.atan2(x - a, z - c), Math.asin((y - b) / radius), radius, fov];
}

export const views = [
  pose([115, 112, 190], [1, 32, -12], 47),
  pose([37, 73, 89], [-6, 32, 12], 48),
  pose([101, 68, -79], [-33, 49, -258], 53),
  pose([19.2, 66.3, 2], [10.5, 61.4, -9], 43),
  pose([42, 32, 107], [56, 12.3, 39], 46),
];

export function targets({ gateGroups, pickables }: Structures, water: Hydraulics, buoy: Group, flow: Flow): Target[] {
  const area = (key: string): Mesh[] => pickables.filter((mesh: Mesh): boolean => mesh.userData.select === key);
  const gates = GATES.map((x: number, index: number): Target => ({
    name: (index + 1) + " 号弧门",
    note: "调整对应闸孔的开度，观察弧门抬升。水流沿泄槽加速，经过挑流鼻坎后落入消力池。",
    at: [x, 50, -4],
    radius: 55,
    objects: [gateGroups[index], ...area("bay" + x), water.bays[index].sheet],
    pose: (): Pose => pose([x + 9, 61, 40], [x, 50, 4], 49),
  }));

  return [
    ...gates,
    {
      name: "水电厂房", note: "发电机组沿坝后厂房并列布置。透过临水侧的玻璃窗可以看到机组上部结构。",
      at: [58, 14, 49], radius: 58, objects: area("powerhouse"),
      pose: (): Pose => pose([42, 23, 93], [58, 14, 46], 47),
    },
    {
      name: "混凝土坝体", note: "坝顶道路沿弧线跨越河谷。调整库水位，可观察坝面及两岸岩石随水线变化的湿润带。",
      at: [-46, 44, 2], radius: 125, objects: area("spillway"),
      pose: (): Pose => pose([-84, 75, 105], [-40, 35, 0], 47),
    },
    {
      name: "消力池", note: "挑流水舌在下游形成水跃。切换汛期或闭闸，观察落点、喷雾和尾水泡沫的变化。",
      at: [-4.5, 2, 60], radius: 42, box: [45, 5, 32],
      pose: (): Pose => pose([22.6, 12.1, 90.4], [-5.6, 3.65, 55.8], 48),
    },
    {
      name: "上游库区", note: "上游水位与闸孔开度共同影响泄流。调低水位，观察浅滩和岩石从水面露出。",
      at: (): Point => [0, flow.level, -88], radius: 120, box: [108, 1.2, 140],
      pose: (): Pose => pose([86, 94, -35], [0, flow.level, -103], 53),
    },
    {
      name: "测量浮标", note: "浮标随水面升降，标体的倾斜方向由所在位置的波面坡度决定。",
      at: (): Point => [buoy.position.x, buoy.position.y + 1, buoy.position.z],
      radius: 11, objects: [buoy],
      pose: (): Pose => pose([80, flow.level + 4.5, -110], [75, flow.level + 1, -119], 43),
    },
    ...GATES.map((x: number, index: number): Target => ({
      name: (index + 1) + " 号启闭机", note: "卷筒收放双侧钢丝绳，带动吊块和弧形闸门同步运动。可调整本孔开度观察联动。",
      at: [x, 61.5, -9.3], radius: 18, box: [13, 6.3, 6],
      pose: (): Pose => pose([x + 8.7, 66.3, 4.5], [x, 61.4, -9], 44),
    })),
  ];
}
