import { CesiumCanvas } from "@/shared/cesium/CesiumCanvas";
import canvas from "@/shared/cesium/CesiumCanvas.module.scss";
import { ActionButtons, CesiumReference, CesiumStatus, SliderFields } from "@/shared/cesium/CesiumControls";
import { useCesiumViewer } from "@/shared/cesium/useCesiumViewer";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { example } from "./meta";
import { setup } from "./setup";
import { DigitalCityOverview } from "./DigitalCityOverview";

export default function DigitalTwinPage(): React.JSX.Element {
  const viewer = useCesiumViewer(setup);
  return (
    <CesiumCanvas key={viewer.revision} name={example.name} viewer={viewer} onReset={viewer.reset}>
      <ExampleOverlay classNames={{ overlay: canvas.stacked }} engine="Cesium" {...example} status={viewer.message} onReset={viewer.reset}
        reference={<CesiumReference href="https://support.kqgeo.com:18700/#/webgl/examples/detail?id=9_0_1digitalCity2" label="参考数字城市 2.0" />}>
        <ActionButtons viewer={viewer} actions={viewer.session?.actions} />
        <SliderFields viewer={viewer} sliders={viewer.session?.sliders} />
      </ExampleOverlay>
      {viewer.session && !viewer.error && <DigitalCityOverview />}
      <CesiumStatus loading={viewer.loading} error={viewer.error} />
    </CesiumCanvas>
  );
}
