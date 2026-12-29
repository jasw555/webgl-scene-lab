import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function CzmlPage(): React.JSX.Element {
  return <CesiumScene id="czml" setup={setup} />;
}
