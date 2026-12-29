import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function ClusteringPage(): React.JSX.Element {
  return <CesiumScene id="clustering" setup={setup} />;
}
