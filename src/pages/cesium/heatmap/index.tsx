import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function HeatmapPage(): React.JSX.Element {
  return <CesiumScene id="heatmap" setup={setup} />;
}
