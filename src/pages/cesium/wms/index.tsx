import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function WmsPage(): React.JSX.Element {
  return <CesiumScene id="wms" setup={setup} />;
}
