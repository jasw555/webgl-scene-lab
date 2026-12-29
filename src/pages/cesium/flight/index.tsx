import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function FlightPage(): React.JSX.Element {
  return <CesiumScene id="flight" setup={setup} />;
}
