import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function ImageryPage(): React.JSX.Element {
  return <CesiumScene id="imagery" setup={setup} />;
}
