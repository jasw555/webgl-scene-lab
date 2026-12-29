import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function CameraPage(): React.JSX.Element {
  return <CesiumScene id="camera" setup={setup} />;
}
