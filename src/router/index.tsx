import Layout from "@/shared/components/Layout";
import { createHashRouter, Navigate, type RouteObject } from "react-router-dom";
import NotFound from "@/pages/errors/NotFound";
import RouteError from "@/pages/errors/RouteError";
import { threejsRoutes } from "./threejs";
import { cesiumRoutes } from "./cesium";
import { THREE_EXAMPLES } from "./threejsCatalog";
import { CESIUM_EXAMPLES } from "./cesiumCatalog";

const catalog = {
  three: THREE_EXAMPLES,
  cesium: CESIUM_EXAMPLES.map((example) => ({ ...example, path: "/cesium/" + example.id })),
};

// 两个默认地址固定，调整示例展示顺序时不会改变已有书签的落点。
export const appRouteObjects: RouteObject[] = [
  {
    path: "/",
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/orbit-controls" replace /> },
      { path: "cesium", element: <Navigate to="/cesium/globe" replace /> },
      {
        element: <Layout catalog={catalog} />,
        children: [...threejsRoutes, ...cesiumRoutes],
      },
      { path: "*", Component: NotFound },
    ],
  },
];

export const router = createHashRouter(appRouteObjects);
