import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function PulsePage(): React.JSX.Element {
  return <CesiumScene id="pulse" setup={setup} />;
}
