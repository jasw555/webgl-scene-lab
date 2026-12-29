import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function PrimitivesPage(): React.JSX.Element {
  return <CesiumScene id="primitives" setup={setup} />;
}
