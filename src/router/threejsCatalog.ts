import { example as windTurbine } from "../pages/threejs/wind-turbine/meta.ts";
import { example as warehouseAgv } from "../pages/threejs/warehouse-agv/meta.ts";
import { example as buildingFloors } from "../pages/threejs/building-floors/meta.ts";
import { example as solarPatrol } from "../pages/threejs/solar-patrol/meta.ts";
import { example as subterra } from "../pages/threejs/subterra/meta.ts";
import { example as fluxCore } from "../pages/threejs/flux-core/meta.ts";
import { example as assemblyHall } from "../pages/threejs/assembly-hall/meta.ts";
import { example as turbofan } from "../pages/threejs/turbofan/meta.ts";
import { example as hydroWorks } from "../pages/threejs/hydro-works/meta.ts";
import { example as tideport } from "../pages/threejs/tideport/meta.ts";
import { example as strata } from "../pages/threejs/strata/meta.ts";
import { example as factory } from "../pages/threejs/factory/meta.ts";
import { example as heliostat } from "../pages/threejs/heliostat/meta.ts";
import { example as skyport } from "../pages/threejs/skyport/meta.ts";
import { example as span } from "../pages/threejs/span/meta.ts";
import { example as refinery } from "../pages/threejs/refinery/meta.ts";
import { example as tomogram } from "../pages/threejs/tomogram/meta.ts";
import { example as droneBallet } from "../pages/threejs/drone-ballet/meta.ts";
import { example as wasteToEnergy } from "../pages/threejs/waste-to-energy/meta.ts";
import { example as glassRing } from "../pages/threejs/glass-ring/meta.ts";
import { example as windTunnel } from "../pages/threejs/wind-tunnel/meta.ts";
import { example as lanyard } from "../pages/threejs/lanyard/meta.ts";
import { example as orbitControls } from "../pages/threejs/orbit-controls/meta.ts";
import { example as geometries } from "../pages/threejs/geometries/meta.ts";
import { example as cameras } from "../pages/threejs/cameras/meta.ts";
import { example as materials } from "../pages/threejs/materials/meta.ts";
import { example as lighting } from "../pages/threejs/lighting/meta.ts";
import { example as modelLoader } from "../pages/threejs/model-loader/meta.ts";
import { example as animation } from "../pages/threejs/animation/meta.ts";
import { example as curves } from "../pages/threejs/curves/meta.ts";
import { example as picking } from "../pages/threejs/picking/meta.ts";
import { example as transform } from "../pages/threejs/transform/meta.ts";
import { example as particles } from "../pages/threejs/particles/meta.ts";
import { example as clipping } from "../pages/threejs/clipping/meta.ts";
import { example as renderTarget } from "../pages/threejs/render-target/meta.ts";
import { example as postprocessing } from "../pages/threejs/postprocessing/meta.ts";
import { example as shader } from "../pages/threejs/shader/meta.ts";
import { example as instancing } from "../pages/threejs/instancing/meta.ts";
import { example as physics } from "../pages/threejs/physics/meta.ts";
import { example as map } from "../pages/threejs/map/meta.ts";
import { example as panorama } from "../pages/threejs/panorama/meta.ts";
import { example as vrHouse } from "../pages/threejs/vr-house/meta.ts";
import { example as houseTour } from "../pages/threejs/house-tour/meta.ts";
import { example as textures } from "../pages/threejs/textures/meta.ts";
import { example as sprites } from "../pages/threejs/sprites/meta.ts";
import { example as lod } from "../pages/threejs/lod/meta.ts";
import { example as morph } from "../pages/threejs/morph/meta.ts";
import { example as skinning } from "../pages/threejs/skinning/meta.ts";
import { example as dragControls } from "../pages/threejs/drag-controls/meta.ts";
import { example as decals } from "../pages/threejs/decals/meta.ts";
import { example as reflector } from "../pages/threejs/reflector/meta.ts";
import { example as multiView } from "../pages/threejs/multi-view/meta.ts";
import { example as instancedPicking } from "../pages/threejs/instanced-picking/meta.ts";

// 仅汇总导航顺序，场景代码由对应路由按需加载。
export const THREE_EXAMPLES = [
  // 实战场景
  windTurbine, warehouseAgv, buildingFloors, solarPatrol, subterra, fluxCore, assemblyHall,
  turbofan, hydroWorks, tideport, strata, factory, heliostat, skyport, span, refinery, tomogram,
  droneBallet, wasteToEnergy,
  // 基础场景
  orbitControls, geometries, cameras,
  // 材质与光照
  materials, lighting,
  // 模型与动画
  modelLoader, animation, curves,
  // 交互与编辑
  picking, transform,
  // 特效与渲染
  particles, clipping, renderTarget, postprocessing, shader, glassRing,
  // 性能与物理
  instancing, physics, windTunnel, lanyard,
  // 地图与空间
  map, panorama, vrHouse, houseTour,
  // 材质与光照
  textures,
  // 交互与编辑
  sprites,
  // 性能与物理
  lod,
  // 模型与动画
  morph, skinning,
  // 交互与编辑
  dragControls,
  // 材质与光照
  decals,
  // 特效与渲染
  reflector, multiView,
  // 性能与物理
  instancedPicking,
];
