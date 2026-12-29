import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function VolumesPage(): React.JSX.Element {
  return <CesiumScene id="volumes" setup={setup} />;
}
