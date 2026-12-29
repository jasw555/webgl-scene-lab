import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function TilesClippingPage(): React.JSX.Element {
  return <CesiumScene id="tiles-clipping" setup={setup} />;
}
