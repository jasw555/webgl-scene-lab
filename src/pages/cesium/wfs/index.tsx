import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function WfsPage(): React.JSX.Element {
  return <CesiumScene id="wfs" setup={setup} />;
}
