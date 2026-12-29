import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function GeojsonPage(): React.JSX.Element {
  return <CesiumScene id="geojson" setup={setup} />;
}
