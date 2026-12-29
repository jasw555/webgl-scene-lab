import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function ClippingPage(): React.JSX.Element {
  return <CesiumScene id="clipping" setup={setup} />;
}
