import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

export const threejsRoutes: RouteObject[] = [
  // 实战场景
  { path: "three/wind-turbine", Component: lazy(() => import("@/pages/threejs/wind-turbine")) },
  { path: "three/warehouse-agv", Component: lazy(() => import("@/pages/threejs/warehouse-agv")) },
  { path: "three/building-floors", Component: lazy(() => import("@/pages/threejs/building-floors")) },
  { path: "three/solar-patrol", Component: lazy(() => import("@/pages/threejs/solar-patrol")) },
  { path: "three/subterra", Component: lazy(() => import("@/pages/threejs/subterra")) },
  { path: "three/flux-core", Component: lazy(() => import("@/pages/threejs/flux-core")) },
  { path: "three/assembly-hall", Component: lazy(() => import("@/pages/threejs/assembly-hall")) },
  { path: "three/turbofan", Component: lazy(() => import("@/pages/threejs/turbofan")) },
  { path: "three/hydro-works", Component: lazy(() => import("@/pages/threejs/hydro-works")) },
  { path: "three/tideport", Component: lazy(() => import("@/pages/threejs/tideport")) },
  { path: "three/strata", Component: lazy(() => import("@/pages/threejs/strata")) },
  { path: "three/factory", Component: lazy(() => import("@/pages/threejs/factory")) },
  { path: "three/heliostat", Component: lazy(() => import("@/pages/threejs/heliostat")) },
  { path: "three/skyport", Component: lazy(() => import("@/pages/threejs/skyport")) },
  { path: "three/span", Component: lazy(() => import("@/pages/threejs/span")) },
  { path: "three/refinery", Component: lazy(() => import("@/pages/threejs/refinery")) },
  { path: "three/tomogram", Component: lazy(() => import("@/pages/threejs/tomogram")) },
  { path: "three/drone-ballet", Component: lazy(() => import("@/pages/threejs/drone-ballet")) },
  { path: "three/waste-to-energy", Component: lazy(() => import("@/pages/threejs/waste-to-energy")) },

  // 基础场景
  { path: "orbit-controls", Component: lazy(() => import("@/pages/threejs/orbit-controls")) },
  { path: "three/geometries", Component: lazy(() => import("@/pages/threejs/geometries")) },
  { path: "three/cameras", Component: lazy(() => import("@/pages/threejs/cameras")) },

  // 材质与光照
  { path: "three/materials", Component: lazy(() => import("@/pages/threejs/materials")) },
  { path: "three/lighting", Component: lazy(() => import("@/pages/threejs/lighting")) },
  { path: "three/textures", Component: lazy(() => import("@/pages/threejs/textures")) },
  { path: "three/decals", Component: lazy(() => import("@/pages/threejs/decals")) },

  // 模型与动画
  { path: "three/model-loader", Component: lazy(() => import("@/pages/threejs/model-loader")) },
  { path: "three/animation", Component: lazy(() => import("@/pages/threejs/animation")) },
  { path: "three/curves", Component: lazy(() => import("@/pages/threejs/curves")) },
  { path: "three/morph", Component: lazy(() => import("@/pages/threejs/morph")) },
  { path: "three/skinning", Component: lazy(() => import("@/pages/threejs/skinning")) },

  // 交互与编辑
  { path: "three/picking", Component: lazy(() => import("@/pages/threejs/picking")) },
  { path: "three/transform", Component: lazy(() => import("@/pages/threejs/transform")) },
  { path: "three/sprites", Component: lazy(() => import("@/pages/threejs/sprites")) },
  { path: "three/drag-controls", Component: lazy(() => import("@/pages/threejs/drag-controls")) },

  // 特效与渲染
  { path: "three/particles", Component: lazy(() => import("@/pages/threejs/particles")) },
  { path: "three/clipping", Component: lazy(() => import("@/pages/threejs/clipping")) },
  { path: "three/render-target", Component: lazy(() => import("@/pages/threejs/render-target")) },
  { path: "postprocessing", Component: lazy(() => import("@/pages/threejs/postprocessing")) },
  { path: "shader", Component: lazy(() => import("@/pages/threejs/shader")) },
  { path: "three/reflector", Component: lazy(() => import("@/pages/threejs/reflector")) },
  { path: "three/multi-view", Component: lazy(() => import("@/pages/threejs/multi-view")) },
  { path: "three/glass-ring", Component: lazy(() => import("@/pages/threejs/glass-ring")) },

  // 性能与物理
  { path: "instancing", Component: lazy(() => import("@/pages/threejs/instancing")) },
  { path: "physics", Component: lazy(() => import("@/pages/threejs/physics")) },
  { path: "three/lod", Component: lazy(() => import("@/pages/threejs/lod")) },
  { path: "three/instanced-picking", Component: lazy(() => import("@/pages/threejs/instanced-picking")) },
  { path: "three/wind-tunnel", Component: lazy(() => import("@/pages/threejs/wind-tunnel")) },
  { path: "three/lanyard", Component: lazy(() => import("@/pages/threejs/lanyard")) },

  // 地图与空间
  { path: "map", Component: lazy(() => import("@/pages/threejs/map")) },
  { path: "panorama", Component: lazy(() => import("@/pages/threejs/panorama")) },
  { path: "vr-house", Component: lazy(() => import("@/pages/threejs/vr-house")) },
  { path: "three/house-tour", Component: lazy(() => import("@/pages/threejs/house-tour")) },
];
