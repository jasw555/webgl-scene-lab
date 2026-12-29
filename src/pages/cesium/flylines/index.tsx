import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function FlylinesPage(): React.JSX.Element {
  return <CesiumScene id="flylines" setup={setup} />;
}
