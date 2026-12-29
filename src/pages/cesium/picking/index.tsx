import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function PickingPage(): React.JSX.Element {
  return <CesiumScene id="picking" setup={setup} />;
}
