import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function KmlPage(): React.JSX.Element {
  return <CesiumScene id="kml" setup={setup} />;
}
