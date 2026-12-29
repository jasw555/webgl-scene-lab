import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function BufferPage(): React.JSX.Element {
  return <CesiumScene id="buffer" setup={setup} />;
}
