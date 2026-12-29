import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function SatellitePage(): React.JSX.Element {
  return <CesiumScene id="satellite" setup={setup} />;
}
