import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function AreaPage(): React.JSX.Element {
  return <CesiumScene id="area" setup={setup} />;
}
