import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function GeojsonExportPage(): React.JSX.Element {
  return <CesiumScene id="geojson-export" setup={setup} />;
}
