import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function WaterPage(): React.JSX.Element {
  return <CesiumScene id="water" setup={setup} />;
}
