import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function CoordinatesPage(): React.JSX.Element {
  return <CesiumScene id="coordinates" setup={setup} />;
}
