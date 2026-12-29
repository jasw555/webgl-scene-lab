import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function ImageOverlayPage(): React.JSX.Element {
  return <CesiumScene id="image-overlay" setup={setup} />;
}
