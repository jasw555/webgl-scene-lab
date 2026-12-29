import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function ThematicPage(): React.JSX.Element {
  return <CesiumScene id="thematic" setup={setup} />;
}
