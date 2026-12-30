import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

export const cesiumRoutes: RouteObject[] = [
  // 实战场景
  { path: "cesium/offshore-wind", Component: lazy(() => import("@/pages/cesium/offshore-wind")) },

  // 图层
  { path: "cesium/globe", Component: lazy(() => import("@/pages/cesium/globe")) },
  { path: "cesium/imagery", Component: lazy(() => import("@/pages/cesium/imagery")) },
  { path: "cesium/grid", Component: lazy(() => import("@/pages/cesium/grid")) },
  { path: "cesium/terrain", Component: lazy(() => import("@/pages/cesium/terrain")) },
  { path: "cesium/geojson", Component: lazy(() => import("@/pages/cesium/geojson")) },
  { path: "cesium/tiles3d", Component: lazy(() => import("@/pages/cesium/tiles3d")) },
  { path: "cesium/wms", Component: lazy(() => import("@/pages/cesium/wms")) },
  { path: "cesium/wmts", Component: lazy(() => import("@/pages/cesium/wmts")) },
  { path: "cesium/image-overlay", Component: lazy(() => import("@/pages/cesium/image-overlay")) },

  // 单体对象
  { path: "cesium/points", Component: lazy(() => import("@/pages/cesium/points")) },
  { path: "cesium/polylines", Component: lazy(() => import("@/pages/cesium/polylines")) },
  { path: "cesium/polygons", Component: lazy(() => import("@/pages/cesium/polygons")) },
  { path: "cesium/volumes", Component: lazy(() => import("@/pages/cesium/volumes")) },
  { path: "cesium/model", Component: lazy(() => import("@/pages/cesium/model")) },

  // 场景
  { path: "cesium/camera", Component: lazy(() => import("@/pages/cesium/camera")) },
  { path: "cesium/scene-mode", Component: lazy(() => import("@/pages/cesium/scene-mode")) },
  { path: "cesium/picking", Component: lazy(() => import("@/pages/cesium/picking")) },
  { path: "cesium/split", Component: lazy(() => import("@/pages/cesium/split")) },
  { path: "cesium/camera-tour", Component: lazy(() => import("@/pages/cesium/camera-tour")) },
  { path: "cesium/coordinates", Component: lazy(() => import("@/pages/cesium/coordinates")) },

  // 可视化
  { path: "cesium/flylines", Component: lazy(() => import("@/pages/cesium/flylines")) },
  { path: "cesium/digital-twin", Component: lazy(() => import("@/pages/cesium/digital-twin")) },
  { path: "cesium/flight", Component: lazy(() => import("@/pages/cesium/flight")) },
  { path: "cesium/heatmap", Component: lazy(() => import("@/pages/cesium/heatmap")) },
  { path: "cesium/bars", Component: lazy(() => import("@/pages/cesium/bars")) },
  { path: "cesium/pulse", Component: lazy(() => import("@/pages/cesium/pulse")) },
  { path: "cesium/clustering", Component: lazy(() => import("@/pages/cesium/clustering")) },
  { path: "cesium/thematic", Component: lazy(() => import("@/pages/cesium/thematic")) },
  { path: "cesium/wind-field", Component: lazy(() => import("@/pages/cesium/wind-field")) },

  // 量测
  { path: "cesium/distance", Component: lazy(() => import("@/pages/cesium/distance")) },
  { path: "cesium/area", Component: lazy(() => import("@/pages/cesium/area")) },

  // 分析
  { path: "cesium/clipping", Component: lazy(() => import("@/pages/cesium/clipping")) },
  { path: "cesium/flooding", Component: lazy(() => import("@/pages/cesium/flooding")) },
  { path: "cesium/sightline", Component: lazy(() => import("@/pages/cesium/sightline")) },
  { path: "cesium/buffer", Component: lazy(() => import("@/pages/cesium/buffer")) },
  { path: "cesium/shadows", Component: lazy(() => import("@/pages/cesium/shadows")) },
  { path: "cesium/tiles-clipping", Component: lazy(() => import("@/pages/cesium/tiles-clipping")) },

  // 编辑
  { path: "cesium/drawing", Component: lazy(() => import("@/pages/cesium/drawing")) },
  { path: "cesium/geojson-export", Component: lazy(() => import("@/pages/cesium/geojson-export")) },

  // 数据加载
  { path: "cesium/czml", Component: lazy(() => import("@/pages/cesium/czml")) },
  { path: "cesium/kml", Component: lazy(() => import("@/pages/cesium/kml")) },
  { path: "cesium/wfs", Component: lazy(() => import("@/pages/cesium/wfs")) },

  // 性能
  { path: "cesium/primitives", Component: lazy(() => import("@/pages/cesium/primitives")) },

  // 地形与量测
  { path: "cesium/terrain-profile", Component: lazy(() => import("@/pages/cesium/terrain-profile")) },
  { path: "cesium/terrain-clamp", Component: lazy(() => import("@/pages/cesium/terrain-clamp")) },

  // 场景特效
  { path: "cesium/weather", Component: lazy(() => import("@/pages/cesium/weather")) },
  { path: "cesium/water", Component: lazy(() => import("@/pages/cesium/water")) },
  { path: "cesium/atmosphere", Component: lazy(() => import("@/pages/cesium/atmosphere")) },

  // 动态场景
  { path: "cesium/satellite", Component: lazy(() => import("@/pages/cesium/satellite")) },
  { path: "cesium/sensors", Component: lazy(() => import("@/pages/cesium/sensors")) },

  // 行业场景
  { path: "cesium/underground", Component: lazy(() => import("@/pages/cesium/underground")) },
  { path: "cesium/rail-progress", Component: lazy(() => import("@/pages/cesium/rail-progress")) },
];
