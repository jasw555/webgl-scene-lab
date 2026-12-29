import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function TerrainProfilePage(): React.JSX.Element {
  return <CesiumScene id="terrain-profile" setup={setup} />;
}
