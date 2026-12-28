import { lazy } from "react";

export const Layout = lazy(() => import("@/shared/components/Layout"));
export const Map = lazy(() => import("@/pages/threejs/map"));
export const VrHouse = lazy(() => import("@/pages/threejs/vr-house"));
export const Panorama = lazy(() => import("@/pages/threejs/panorama"));
export const OrbitControls = lazy(() => import("@/pages/threejs/orbit-controls"));
export const Postprocessing = lazy(() => import("@/pages/threejs/postprocessing"));
export const Instancing = lazy(() => import("@/pages/threejs/instancing"));
export const Physics = lazy(() => import("@/pages/threejs/physics"));
export const Shader = lazy(() => import("@/pages/threejs/shader"));
export const CesiumExamples = lazy(() => import("@/pages/cesium"));
export const ThreeExamples = lazy(() => import("@/pages/threejs"));
