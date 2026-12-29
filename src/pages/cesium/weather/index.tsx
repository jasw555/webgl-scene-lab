import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function WeatherPage(): React.JSX.Element {
  return <CesiumScene id="weather" setup={setup} />;
}
