import { lazy, Suspense, useState } from "react";
import { useParams } from "react-router-dom";
import { ADVANCED_EXPERIMENT_IDS, BASIC_EXPERIMENT_IDS, EXTENDED_EXPERIMENT_IDS } from "@/three/examples";
import NotFound from "@/pages/errors/NotFound";
import type { ExperimentProps } from "./types";

const BasicExample = lazy(() => import("./basic/BasicExample").then((module) => ({ default: module.BasicExample })));
const AdvancedExample = lazy(() => import("./advanced").then((module) => ({ default: module.AdvancedExample })));
const ExtendedExample = lazy(() => import("./extended").then((module) => ({ default: module.ExtendedExample })));
const HouseTourExample = lazy(() => import("../house-tour").then((module) => ({ default: module.HouseTourExample })));

function ExampleContent(props: ExperimentProps): React.JSX.Element {
  if (props.id === "house-tour") return <HouseTourExample onReset={props.onReset} />;
  if (BASIC_EXPERIMENT_IDS.includes(props.id)) return <BasicExample {...props} />;
  if (ADVANCED_EXPERIMENT_IDS.includes(props.id)) return <AdvancedExample {...props} />;
  if (EXTENDED_EXPERIMENT_IDS.includes(props.id)) return <ExtendedExample {...props} />;
  return <NotFound />;
}

export default function ThreeExamplesPage(): React.JSX.Element {
  const { exampleId } = useParams<{ exampleId: string }>();
  const [revision, setRevision] = useState(0);
  if (!exampleId) return <NotFound />;
  const onReset = (): void => setRevision((value: number): number => value + 1);
  // key 同时包含路由和重置版本：重置不仅回填滑块，还完整卸载场景，触发所有资源清理。
  return (
    <Suspense fallback={<p role="status">正在加载 Three.js 示例…</p>}>
      <ExampleContent key={`${exampleId}-${revision}`} id={exampleId} onReset={onReset} />
    </Suspense>
  );
}
