import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function PolygonsPage(): React.JSX.Element {
  return <CesiumScene id="polygons" setup={setup} />;
}
