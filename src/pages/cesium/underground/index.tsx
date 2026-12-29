import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function UndergroundPage(): React.JSX.Element {
  return <CesiumScene id="underground" setup={setup} />;
}
