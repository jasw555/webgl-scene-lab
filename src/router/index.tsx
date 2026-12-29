import { lazy } from "react";
import { createHashRouter, Navigate, type RouteObject } from "react-router-dom";
import NotFound from "@/pages/errors/NotFound";
import RouteError from "@/pages/errors/RouteError";
import { threejsRoutes } from "./threejs";
import { cesiumRoutes } from "./cesium";

// 两个默认地址固定，调整示例展示顺序时不会改变已有书签的落点。
export const appRouteObjects: RouteObject[] = [
  {
    path: "/",
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/orbit-controls" replace /> },
      { path: "cesium", element: <Navigate to="/cesium/globe" replace /> },
      {
        Component: lazy(() => import("@/shared/components/Layout")),
        children: [...threejsRoutes, ...cesiumRoutes],
      },
      { path: "*", Component: NotFound },
    ],
  },
];

export const router = createHashRouter(appRouteObjects);
