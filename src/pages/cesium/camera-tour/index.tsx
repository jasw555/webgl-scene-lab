import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function CameraTourPage(): React.JSX.Element {
  return <CesiumScene id="camera-tour" setup={setup} />;
}
