import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function DrawingPage(): React.JSX.Element {
  return <CesiumScene id="drawing" setup={setup} />;
}
