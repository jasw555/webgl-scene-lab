import type { Point } from "./geometry.ts";

interface TurbinePart {
  name: string;
  detail: string;
  anchor: Point;
  distance: number;
}

export const parts = {
  rotor: { name: "轮毂变桨系统", detail: "轮毂汇集三片叶片的转矩，变桨执行机构调节叶片迎风角，控制风轮吸收的功率。", anchor: [-0.4, 0, 0], distance: 8.5 },
  pitch: { name: "变桨轴承", detail: "轴承连接叶根和轮毂，承受叶片载荷，同时允许叶片绕自身轴线转动。", anchor: [-0.1, 0.95, 0], distance: 7.5 },
  shaft: { name: "低速主轴", detail: "风轮带动主轴低速旋转。主轴通过轴承支撑，将大转矩传入增速齿轮箱。", anchor: [-1.75, 0, 0], distance: 8.5 },
  gearbox: { name: "增速齿轮箱", detail: "齿轮组将主轴的低速、大转矩运动转为高速旋转，经联轴器传给发电机。", anchor: [0.2, 0, 0], distance: 8.6 },
  coupling: { name: "高速联轴器", detail: "连接齿轮箱输出轴和发电机转轴，传递转矩，并补偿两轴之间的微小偏移。", anchor: [1.55, 0, 0], distance: 7 },
  generator: { name: "永磁发电机", detail: "转子带动永磁体旋转，变化的磁场在定子绕组中产生感应电动势，将机械能转化为电能。", anchor: [3.5, 0, 0], distance: 9.8 },
  converter: { name: "变流与电控", detail: "变流器调节发电机输出的电压和频率，使电能满足并网要求。电控系统协调机组运行。", anchor: [5.55, 0.2, 0], distance: 8.6 },
  bedplate: { name: "机舱承载底架", detail: "底架固定主轴、齿轮箱和发电机，保持传动链对中，并将机舱载荷传给偏航支承。", anchor: [1.6, -1, 0], distance: 16 },
  yaw: { name: "偏航与塔筒", detail: "塔筒承担机舱和风轮的载荷。偏航机构带动机舱绕塔筒转动，使风轮朝向来风。", anchor: [1.7, -1.9, 0], distance: 11 },
} satisfies Record<string, TurbinePart>;

export type PartId = keyof typeof parts;
export const partIds = Object.keys(parts) as PartId[];
export const markers: PartId[] = ["rotor", "gearbox", "generator"];
