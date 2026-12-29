import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function ShadowsPage(): React.JSX.Element {
  return <CesiumScene id="shadows" setup={setup} />;
}
