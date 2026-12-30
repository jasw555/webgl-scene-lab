import * as T from "three";
import { Fabric, mount } from "../../../shared/threejs/effects/fabric.ts";
import { lightField } from "../../../shared/threejs/effects/lightField.ts";
import { createPipeFlow } from "../../../shared/threejs/effects/pipeFlow.ts";
import type { Context, Model, Pose, State, Target } from "../../../shared/threejs/lab/types.ts";
import { buildCrane } from "./crane.ts";
import { buildBoiler } from "./boiler.ts";
import { buildTurbine } from "./turbine.ts";
import { buildCleanup } from "./cleanup.ts";
import { deck } from "./platform.ts";
import { followPose, gas, grabPose, overview, period, steam, water } from "./process.ts";

function lighting({ scene, renderer, compact }: Context): void {
  lightField(scene);
  scene.background = new T.Color(0x152f41);
  scene.environmentIntensity = .73;
  const sun = new T.DirectionalLight(0xffead0, 2.65);
  sun.position.set(-11, 23, 14);
  renderer.shadowMap.enabled = true;
  sun.castShadow = true;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { near: .1, far: 70, left: -18, right: 18, bottom: -18, top: 18 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .027;
  const rim = new T.DirectionalLight(0x9edfff, 1.8);
  rim.position.set(7, 9, -13);
  scene.add(sun, rim, new T.HemisphereLight(0xe7faff, 0x6c8294, 1.28));
}

function pipes(scene: T.Scene): (s: State) => void {
  const line = { sides: 14, tension: .18, interval: 1.58, steps: 160 };
  const vapor = createPipeFlow(scene, [steam], { ...line, color: 0x35d5ff, radius: .17 });
  const flue = createPipeFlow(scene, [gas], { ...line, color: 0xff942f, radius: .28 });
  const feed = createPipeFlow(scene, [water], { ...line, color: 0x23bbae, radius: .105 });
  // 跟拍时透视显示塔器与烟囱内的流向，离开跟拍或关闭流向后恢复实体遮挡。
  flue.tube.renderOrder = 1;
  return ({ t, values, view, selected }: State): void => {
    const distance = t * line.interval / period;
    const enabled = !!values.flow;
    const hot = view === 4 && selected === null;
    const cold = view === 3 && selected === null;
    flue.tube.material.depthTest = !(enabled && hot);
    vapor.seek(distance * 18, hot ? .4 : 1, enabled && !hot, cold);
    flue.seek(distance * 23, cold ? .4 : 1, enabled && !cold, hot);
    feed.seek(distance * 13, .83, enabled && !hot);
  };
}

export function createModel(ctx: Context): Model {
  lighting(ctx);
  return buildPlant(ctx.scene, ctx.cam);
}

export function buildPlant(scene: T.Scene, cam: T.PerspectiveCamera): Model {
  const f = new Fabric();
  deck(f, scene);
  const pit = mount(scene), furnace = mount(scene), boiler = mount(scene);
  const turbine = mount(scene), generator = mount(scene);
  const scrubber = mount(scene), filter = mount(scene), stack = mount(scene);
  const grab = buildCrane(f, pit);
  const burn = buildBoiler(f, furnace, boiler);
  const spin = buildTurbine(f, turbine, generator);
  const extract = buildCleanup(f, scrubber, filter, stack);
  const flow = pipes(scene);
  const targets: Target[] = [
    { name: "垃圾贮坑与抓斗", note: "桥式抓斗从贮坑抓料，提升后横移到料斗上方。垃圾落入溜槽，由推料器送上炉排。",
      objects: [pit], at: [-10.5, 4, 0], radius: 15, pose: (): Pose => [-10.1, 4, 0, .32, .32, 15.7, 41] },
    { name: "机械炉排炉", note: "活动炉排往复推料。垃圾沿斜面依次干燥、燃烧并燃尽，留下的炉渣从末端排出。",
      objects: [furnace], at: [-3.42, 3, 1.2], radius: 9, set: { casing: 0 },
      pose: (): Pose => [-3.45, 2.87, .32, -.12, .12, 8.9, 39] },
    { name: "余热锅炉", note: "高温烟气流过受热面，管内的水吸热形成蒸汽。过热蒸汽送去发电，降温后的烟气进入净化系统。",
      objects: [boiler], at: [-1.95, 7, 1.04], radius: 11, set: { casing: 0 },
      pose: (): Pose => [-1.22, 6.9, -.21, -.38, .24, 11.75, 39] },
    { name: "汽轮机", note: "蒸汽沿青色管线进入汽轮机，逐级膨胀推动叶轮和主轴。排汽冷凝后经给水系统返回锅炉。",
      objects: [turbine], at: [3.9, 2.05, 3.45], radius: 7.6, pose: (): Pose => [4, 1.9, 3.45, .35, .26, 7.9, 39] },
    { name: "发电机与升压变压器", note: "汽轮机通过联轴器带动发电机转子，定子绕组产生交流电，电能经变压器升压后送出。",
      objects: [generator], at: [7.6, 2.1, 3.5], radius: 11, pose: (): Pose => [9.8, 1.9, 3.45, .38, .4, 11.7, 40] },
    { name: "脱酸反应塔", note: "烟气沿橙色管道从塔顶进入，与雾化的石灰浆接触。酸性气体被中和，反应产物随烟气进入除尘器。",
      objects: [scrubber], at: [4.32, 4.7, -2.95], radius: 13, pose: (): Pose => [4.2, 4, -2, .26, .42, 13, 41] },
    { name: "布袋除尘器", note: "烟气通过滤袋，飞灰和脱酸产生的固体颗粒留在滤袋表面。清灰时，颗粒落入下方灰斗。",
      objects: [filter], at: [8.22, 4.2, -2.95], radius: 11, pose: (): Pose => [8.2, 3.3, -2.4, .29, .44, 11, 39] },
    { name: "引风机与烟囱", note: "引风机维持烟气流动，将净化后的烟气送至烟囱排放。出口的白雾表现水蒸气遇冷凝结。",
      objects: [stack], at: [12.87, 6.4, -2.95], radius: 18, pose: (): Pose => [12.18, 6.1, -2.95, .47, .27, 20.2, 41] },
  ];
  return {
    targets,
    frame(s: State): void {
      grab(s.t);
      burn(s.t, !!s.values.casing);
      spin(s.t);
      extract(s.t);
      flow(s);
    },
    camera({ t, view }: State): Pose {
      if (view === 1) {
        const p = grabPose(t);
        return [p.x, p.y * .42 + 2.33, -.28, .16, .31, 13.7, 42];
      }
      if (view === 2) return [-2.41, 4.74, -.25, -.29, .18, 16, 39];
      if (view === 3 || view === 4) return followPose(t, view === 4);
      return overview(cam.aspect);
    },
  };
}
