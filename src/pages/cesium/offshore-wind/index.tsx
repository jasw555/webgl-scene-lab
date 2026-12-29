import { useLocation } from "react-router-dom";
import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function OffshoreWindPage(): React.JSX.Element {
  const { search } = useLocation();
  return <CesiumScene key={search} id="offshore-wind" setup={setup} search={search} scene3DOnly showControls={false} />;
}
