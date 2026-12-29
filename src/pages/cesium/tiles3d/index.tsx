import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function Tiles3DPage(): React.JSX.Element {
  return <CesiumScene id="tiles3d" setup={setup} />;
}
