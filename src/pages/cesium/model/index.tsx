import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function ModelPage(): React.JSX.Element {
  return <CesiumScene id="model" setup={setup} />;
}
