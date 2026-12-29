import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function GridPage(): React.JSX.Element {
  return <CesiumScene id="grid" setup={setup} />;
}
