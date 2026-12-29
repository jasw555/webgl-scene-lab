import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function GlobePage(): React.JSX.Element {
  return <CesiumScene id="globe" setup={setup} />;
}
