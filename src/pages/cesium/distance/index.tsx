import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function DistancePage(): React.JSX.Element {
  return <CesiumScene id="distance" setup={setup} />;
}
