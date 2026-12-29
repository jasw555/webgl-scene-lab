import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function SightlinePage(): React.JSX.Element {
  return <CesiumScene id="sightline" setup={setup} />;
}
