import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function PolylinesPage(): React.JSX.Element {
  return <CesiumScene id="polylines" setup={setup} />;
}
