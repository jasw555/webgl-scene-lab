import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function SceneModePage(): React.JSX.Element {
  return <CesiumScene id="scene-mode" setup={setup} />;
}
