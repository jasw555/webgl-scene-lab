import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function WmtsPage(): React.JSX.Element {
  return <CesiumScene id="wmts" setup={setup} />;
}
