import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function AtmospherePage(): React.JSX.Element {
  return <CesiumScene id="atmosphere" setup={setup} />;
}
