import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function PointsPage(): React.JSX.Element {
  return <CesiumScene id="points" setup={setup} />;
}
