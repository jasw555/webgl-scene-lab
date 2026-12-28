import type { Vector3Tuple } from "three";

interface Site {
  name: string;
  description: string;
  anchor: Vector3Tuple;
  offset: Vector3Tuple;
}

export const sites = {
  agv: { name: "AGV-01", description: "沿青色导引线巡游，在输送带接货，送至货架后空车返回。", anchor: [0, 0.85, 0], offset: [4, 4.1, 5.2] },
  belt: { name: "入库输送带", description: "货箱从月台进入输送带。小车停稳后抬升承载台，与输送带齐平接货。", anchor: [-12.4, 0.95, -5.5], offset: [4.8, 6.4, 10.6] },
  rack: { name: "立体货架", description: "载货小车在接驳口停靠，抬升承载台，将货箱送入货架下层的入库通道。", anchor: [9.1, 1.35, -1.5], offset: [-7.2, 5.1, 7.4] },
  sorting: { name: "分拣工作站", description: "两排机械臂沿辊道布置，夹具随关节转动，在各自工位分拣包裹。", anchor: [0, 1.1, 0], offset: [6.4, 8.4, 10.5] },
  cold: { name: "冷链仓", description: "独立的封闭仓体位于回程通道外侧，双侧滑门与常温作业区隔开。", anchor: [7.4, 1.7, -8.8], offset: [-3.4, 5.8, 12] },
  truck: { name: "装卸月台", description: "货车倒靠月台，通过仓门与室内转运区衔接。", anchor: [19.3, 1.8, 5.5], offset: [10.5, 7, 7.6] },
} satisfies Record<string, Site>;

export type SiteId = keyof typeof sites;
export const siteIds = Object.keys(sites) as SiteId[];
export const markers: SiteId[] = ["belt", "rack", "agv"];
