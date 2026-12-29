import { CesiumScene } from "@/shared/cesium/CesiumScene";
import { setup } from "./setup";

export default function DigitalTwinPage(): React.JSX.Element {
  return <CesiumScene id="digital-twin" setup={setup} reference={{
    href: "https://support.kqgeo.com:18700/#/webgl/examples/detail?id=9_0_1digitalCity2",
    label: "参考数字城市 2.0",
  }} />;
}
