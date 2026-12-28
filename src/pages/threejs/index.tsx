import { lazy, Suspense, useState, type ComponentType } from "react";
import { useParams } from "react-router-dom";
import NotFound from "@/pages/errors/NotFound";
import type { ThreePageId } from "@/shared/threejs/examples";
import type { ExamplePageProps } from "@/shared/threejs/types";

// 每个示例独立打包，新增目录项时由类型检查保证入口完整。
const pages: Record<ThreePageId, ComponentType<ExamplePageProps>> = {
  "wind-turbine": lazy(() => import("./wind-turbine").then((module) => ({ default: module.WindTurbineExample }))),
  "warehouse-agv": lazy(() => import("./warehouse-agv").then((module) => ({ default: module.WarehouseAgvExample }))),
  "building-floors": lazy(() => import("./building-floors").then((module) => ({ default: module.BuildingFloorsExample }))),
  "solar-patrol": lazy(() => import("./solar-patrol")),
  subterra: lazy(() => import("./subterra").then((module) => ({ default: module.SubterraExample }))),
  "flux-core": lazy(() => import("./flux-core").then((module) => ({ default: module.FluxCoreExample }))),
  "assembly-hall": lazy(() => import("./assembly-hall").then((module) => ({ default: module.AssemblyHallExample }))),
  turbofan: lazy(() => import("./turbofan").then((module) => ({ default: module.TurbofanExample }))),
  "hydro-works": lazy(() => import("./hydro-works")),
  tideport: lazy(() => import("./tideport")),
  strata: lazy(() => import("./strata")),
  factory: lazy(() => import("./factory")),
  heliostat: lazy(() => import("./heliostat")),
  skyport: lazy(() => import("./skyport")),
  span: lazy(() => import("./span")),
  refinery: lazy(() => import("./refinery")),
  tomogram: lazy(() => import("./tomogram")),
  "drone-ballet": lazy(() => import("./drone-ballet")),
  geometries: lazy(() => import("./geometries")),
  cameras: lazy(() => import("./cameras")),
  materials: lazy(() => import("./materials")),
  lighting: lazy(() => import("./lighting")),
  "model-loader": lazy(() => import("./model-loader")),
  animation: lazy(() => import("./animation")),
  curves: lazy(() => import("./curves")),
  picking: lazy(() => import("./picking")),
  transform: lazy(() => import("./transform")),
  particles: lazy(() => import("./particles")),
  clipping: lazy(() => import("./clipping")),
  "render-target": lazy(() => import("./render-target")),
  "house-tour": lazy(() => import("./house-tour").then((module) => ({ default: module.HouseTourExample }))),
  textures: lazy(() => import("./textures")),
  sprites: lazy(() => import("./sprites")),
  lod: lazy(() => import("./lod")),
  morph: lazy(() => import("./morph")),
  skinning: lazy(() => import("./skinning")),
  "drag-controls": lazy(() => import("./drag-controls")),
  decals: lazy(() => import("./decals")),
  reflector: lazy(() => import("./reflector")),
  "multi-view": lazy(() => import("./multi-view")),
  "instanced-picking": lazy(() => import("./instanced-picking")),
};

function isPageId(id: string | undefined): id is ThreePageId {
  return id !== undefined && Object.hasOwn(pages, id);
}

export default function ThreeExamplesPage(): React.JSX.Element {
  const { exampleId } = useParams<{ exampleId: string }>();
  const [revision, setRevision] = useState(0);
  if (!isPageId(exampleId)) return <NotFound />;

  const Example = pages[exampleId];
  const onReset = (): void => setRevision((value: number): number => value + 1);
  // 路由切换和重置均完整卸载场景，触发资源清理。
  return (
    <Suspense fallback={<p role="status">正在加载 Three.js 示例…</p>}>
      <Example key={`${exampleId}-${revision}`} onReset={onReset} />
    </Suspense>
  );
}
