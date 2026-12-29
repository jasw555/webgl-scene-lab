import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function BarsPage(): React.JSX.Element {
  return <CesiumScene id="bars" setup={setup} />;
}
