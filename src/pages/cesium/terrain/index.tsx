import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function TerrainPage(): React.JSX.Element {
  return <CesiumScene id="terrain" setup={setup} />;
}
