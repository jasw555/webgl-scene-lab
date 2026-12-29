import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function SensorsPage(): React.JSX.Element {
  return <CesiumScene id="sensors" setup={setup} />;
}
