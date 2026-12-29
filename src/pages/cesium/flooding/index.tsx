import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function FloodingPage(): React.JSX.Element {
  return <CesiumScene id="flooding" setup={setup} />;
}
