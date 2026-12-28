/* SPDX-License-Identifier: MIT */
import * as T from "three";
import type { Context, Model, Point, Pose, SceneSpec, State, Target } from "../../../shared/threejs/lab/types.ts";
import { buildPlant, type Plant, type Zone } from "./plant.ts";
import { createSurfaces } from "./surfaces.ts";
import { createBuildingSweep } from "./sweep.ts";

interface Building {
  key: Zone;
  name: string;
  note: string;
  at: Point;
  radius: number;
  angle: number;
}

const buildings: Building[] = [
  { key: "cooling", name: "冷却塔", at: [-48, 32, 10], radius: 135, angle: -.51,
    note: "塔壳采用双曲线截面。环形进风口、支撑柱与底部水渠围绕塔心布置。" },
  { key: "boiler1", name: "一号锅炉房", at: [36, 17, -15], radius: 82, angle: -.89,
    note: "沿屋面采光带向下可以看到钢柱和通风百叶，西侧连接高架工艺管线。" },
  { key: "boiler2", name: "二号锅炉房", at: [57, 21, -24], radius: 88, angle: 2.52,
    note: "较高的锅炉房位于北侧。屋面布置通风设备，筒状管道紧邻外墙。" },
  { key: "generator", name: "动力车间", at: [43, 10, 10], radius: 86, angle: -.74,
    note: "长跨厂房与西侧入口相连，屋面成排的天窗为内部工位提供采光。" },
  { key: "extraction", name: "辅助厂房", at: [69, 13, 9], radius: 76, angle: 1.42,
    note: "厂房外侧设有多层检修平台与爬梯，顶部与斜向输送廊相邻。" },
  { key: "bays", name: "装卸车间", at: [44, 6.4, 23], radius: 81, angle: .2,
    note: "南面一列装卸口朝向场内道路，外侧平行布置低位输送管线。" },
  { key: "stacks", name: "排气筒", at: [3, 17, -17], radius: 66, angle: -.85,
    note: "两座排气筒沿中轴布置，钢制爬梯通向带环形护栏的检修平台。" },
  { key: "auxiliary", name: "公用工程区", at: [-6, 7, -32], radius: 60, angle: 3.12,
    note: "北侧立式容器与设备间沿道路布置，南边的管廊接入主厂房。" },
  { key: "pipes", name: "工艺管廊", at: [0, 10, -3], radius: 68, angle: .11,
    note: "上层管线连接冷却塔和生产区，南侧管束由钢支架跨越场内道路。" },
  { key: "conveyor", name: "输送廊", at: [78, 12, 10], radius: 61, angle: 1.85,
    note: "封闭式廊道从场地东侧斜向升至厂房，沿线桁架将荷载传给地面支柱。" },
  { key: "workshop", name: "西侧工坊", at: [-78, 3, -9], radius: 72, angle: -1.5,
    note: "低层配套用房沿西侧道路排列，可从塔后查看各栋建筑的位置关系。" },
  { key: "admin", name: "办公楼", at: [63, 8, 36], radius: 38, angle: -.35,
    note: "南面采用玻璃幕墙和细密竖梃，入口前方连接厂区环路。" },
  { key: "warehouses", name: "仓库", at: [34, 4, 36], radius: 51, angle: .45,
    note: "两栋仓库面向南侧车道，与装卸口、储罐和办公区相邻。" },
  { key: "tanks", name: "储罐组", at: [20, 5, 31], radius: 34, angle: -.57,
    note: "三座储罐采用拱顶结构，罐壁环形加强带和竖向检修梯可近距离观察。" },
  { key: "fans", name: "风冷机组", at: [0, 4, 17], radius: 24, angle: .04,
    note: "四组轴流风机并排布置。切换风机开关，可观察扇叶独立于厂区扫光的启停。" },
  { key: "loading", name: "装卸运输区", at: [-13, 1.65, 29], radius: 29, angle: .82,
    note: "运输车辆经南侧车道进入厂区，东端的前场回车区连通货物堆放点。" },
];

export function plantTargets({ groups }: Plant): Target[] {
  return buildings.map(({ key, name, note, at, radius, angle }: Building): Target => ({
    name, note, at, radius, objects: [groups.get(key)!],
    pose: (): Pose => [...at, angle, key === "fans" ? 1.08 : .59, radius, 38],
  }));
}

// 较窄的初始视场角接近原例的正交轴测构图。近景机位保留透视和空间纵深。
const poses: Pose[] = [
  [0, 9, 0, .593, .471, 405, 23],
  [-44, 31, 9, -.52, .46, 136, 41],
  [46, 14, -3, .86, .61, 153, 38],
  [0, 6, 6, .05, .81, 86, 39],
  [0, 0, 0, 0, 1.53, 251, 36],
];

function lighting(scene: T.Scene, compact: boolean): void {
  scene.add(new T.HemisphereLight('#d7edfa', '#243b49', 2.15));
  const keyLight = new T.DirectionalLight('#e5f2f8', 3.1);
  keyLight.position.set(-75, 150, 100);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(keyLight.shadow.camera, {
    left: -145,
    right: 145,
    top: 130,
    bottom: -100,
    near: 20,
    far: 400,
  });
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.12;
  keyLight.shadow.radius = 3;
  scene.add(keyLight);
  const rim = new T.DirectionalLight('#7ebdda', 1.35);
  rim.position.set(100, 60, -100);
  scene.add(rim);
  const fill = new T.DirectionalLight('#b1cad6', 0.6);
  fill.position.set(0, 25, 150);
  scene.add(fill);
}

function backdrop(scene: T.Scene, night: T.IUniform<number>): void {
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uNight: night },
    vertexShader: "varying vec2 st; void main(){ st=uv; gl_Position=vec4(position.xy,1.,1.); }",
    fragmentShader: `
      uniform float uNight;
      varying vec2 st;
      void main(){
        float n=1.-smoothstep(uNight*1.11-.073,uNight*1.11-.037,st.x);
        vec3 day=mix(vec3(.011,.022,.033),vec3(.059,.127,.185),pow(st.y,2.));
        gl_FragColor=vec4(mix(day,day*.12,n),1.);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  scene.add(sky);
  for (const y of [-18, -7, 18, 27, 36]) {
    const half = y < -10 ? 106.5 : y < 0 ? 101 : 96;
    const z = y < -10 ? 56 : y < 0 ? 53 : 49;
    const corners = [[-half, -z], [half, -z], [half, z], [-half, z]];
    const geometry = new T.BufferGeometry().setFromPoints(
      corners.map(([x, depth]: number[]): T.Vector3 => new T.Vector3(x, y, depth)));
    scene.add(new T.LineLoop(geometry, new T.LineBasicMaterial({
      color: "#66bbdb", transparent: true, opacity: y < 0 ? .38 : .105, depthWrite: false,
    })));
  }
}

function create({ scene, renderer, compact }: Context): Model {
  const plant = buildPlant(scene, createSurfaces());
  const sweep = createBuildingSweep();
  const seen = new Set<T.Material>();
  for (const group of plant.groups.values()) {
    group.traverse((object: T.Object3D): void => {
      if (!(object instanceof T.Mesh)) return;
      const material = object.material;
      if (!(material instanceof T.MeshStandardMaterial) || seen.has(material)) return;
      seen.add(material);
      sweep.apply(material, plant.panels.has(material));
    });
  }
  lighting(scene, compact);
  backdrop(scene, sweep.night);
  // 固定光源和建筑只需生成一次阴影贴图。
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let rotation = 0;
  return {
    targets: plantTargets(plant),
    camera(s: State): Pose { return poses[s.view]; },
    frame(s: State, dt: number): void {
      sweep.update(s.values.mode, !!s.values.scan, s.t, s.paused ? 0 : dt);
      if (s.t === 0) rotation = 0;
      else if (!s.paused && s.values.fans) rotation += dt * 1.8;
      for (const fan of plant.fans) fan.rotation.y = rotation;
    },
  };
}

export const spec: SceneSpec = {
  title: "智慧工厂", english: "INDUSTRIAL PLANT",
  views: ["全厂", "冷却塔", "生产区", "管廊", "俯视"],
  controls: [
    { key: "mode", label: "外观", initial: 0, options: ["日景", "夜景", "白模"] },
    { key: "scan", label: "扫光", initial: 1, options: ["关闭", "开启"] },
    { key: "fans", label: "风机", initial: 1, options: ["停机", "运行"] },
  ],
  near: .6, far: 1800, minDistance: 5, lens: [.86, .22, 1.15], create,
};
