import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function TerrainClampPage(): React.JSX.Element {
  return <CesiumScene id="terrain-clamp" setup={setup} />;
}
