import { example as offshoreWind } from "../pages/cesium/offshore-wind/meta.ts";
import { example as globe } from "../pages/cesium/globe/meta.ts";
import { example as imagery } from "../pages/cesium/imagery/meta.ts";
import { example as grid } from "../pages/cesium/grid/meta.ts";
import { example as terrain } from "../pages/cesium/terrain/meta.ts";
import { example as geojson } from "../pages/cesium/geojson/meta.ts";
import { example as tiles3d } from "../pages/cesium/tiles3d/meta.ts";
import { example as points } from "../pages/cesium/points/meta.ts";
import { example as polylines } from "../pages/cesium/polylines/meta.ts";
import { example as polygons } from "../pages/cesium/polygons/meta.ts";
import { example as volumes } from "../pages/cesium/volumes/meta.ts";
import { example as model } from "../pages/cesium/model/meta.ts";
import { example as camera } from "../pages/cesium/camera/meta.ts";
import { example as sceneMode } from "../pages/cesium/scene-mode/meta.ts";
import { example as picking } from "../pages/cesium/picking/meta.ts";
import { example as split } from "../pages/cesium/split/meta.ts";
import { example as flylines } from "../pages/cesium/flylines/meta.ts";
import { example as digitalTwin } from "../pages/cesium/digital-twin/meta.ts";
import { example as flight } from "../pages/cesium/flight/meta.ts";
import { example as heatmap } from "../pages/cesium/heatmap/meta.ts";
import { example as bars } from "../pages/cesium/bars/meta.ts";
import { example as pulse } from "../pages/cesium/pulse/meta.ts";
import { example as distance } from "../pages/cesium/distance/meta.ts";
import { example as area } from "../pages/cesium/area/meta.ts";
import { example as clipping } from "../pages/cesium/clipping/meta.ts";
import { example as flooding } from "../pages/cesium/flooding/meta.ts";
import { example as drawing } from "../pages/cesium/drawing/meta.ts";
import { example as wms } from "../pages/cesium/wms/meta.ts";
import { example as wmts } from "../pages/cesium/wmts/meta.ts";
import { example as imageOverlay } from "../pages/cesium/image-overlay/meta.ts";
import { example as czml } from "../pages/cesium/czml/meta.ts";
import { example as kml } from "../pages/cesium/kml/meta.ts";
import { example as wfs } from "../pages/cesium/wfs/meta.ts";
import { example as clustering } from "../pages/cesium/clustering/meta.ts";
import { example as thematic } from "../pages/cesium/thematic/meta.ts";
import { example as primitives } from "../pages/cesium/primitives/meta.ts";
import { example as terrainProfile } from "../pages/cesium/terrain-profile/meta.ts";
import { example as terrainClamp } from "../pages/cesium/terrain-clamp/meta.ts";
import { example as sightline } from "../pages/cesium/sightline/meta.ts";
import { example as buffer } from "../pages/cesium/buffer/meta.ts";
import { example as shadows } from "../pages/cesium/shadows/meta.ts";
import { example as tilesClipping } from "../pages/cesium/tiles-clipping/meta.ts";
import { example as weather } from "../pages/cesium/weather/meta.ts";
import { example as water } from "../pages/cesium/water/meta.ts";
import { example as atmosphere } from "../pages/cesium/atmosphere/meta.ts";
import { example as satellite } from "../pages/cesium/satellite/meta.ts";
import { example as sensors } from "../pages/cesium/sensors/meta.ts";
import { example as cameraTour } from "../pages/cesium/camera-tour/meta.ts";
import { example as coordinates } from "../pages/cesium/coordinates/meta.ts";
import { example as underground } from "../pages/cesium/underground/meta.ts";
import { example as geojsonExport } from "../pages/cesium/geojson-export/meta.ts";
import { example as windField } from "../pages/cesium/wind-field/meta.ts";
import { example as railProgress } from "../pages/cesium/rail-progress/meta.ts";

// 仅汇总导航顺序，场景代码由对应路由按需加载。
export const CESIUM_EXAMPLES = [
  // 实战场景
  offshoreWind,
  // 图层
  globe, imagery, grid, terrain, geojson, tiles3d,
  // 单体对象
  points, polylines, polygons, volumes, model,
  // 场景
  camera, sceneMode, picking, split,
  // 可视化
  flylines, digitalTwin, flight, heatmap, bars, pulse, windField,
  // 量测
  distance, area,
  // 分析
  clipping, flooding,
  // 编辑
  drawing,
  // 图层
  wms, wmts, imageOverlay,
  // 数据加载
  czml, kml, wfs,
  // 可视化
  clustering, thematic,
  // 性能
  primitives,
  // 地形与量测
  terrainProfile, terrainClamp,
  // 分析
  sightline, buffer, shadows, tilesClipping,
  // 场景特效
  weather, water, atmosphere,
  // 动态场景
  satellite, sensors,
  // 场景
  cameraTour, coordinates,
  // 行业场景
  underground, railProgress,
  // 编辑
  geojsonExport,
];
