import { CesiumCanvas } from "@/shared/cesium/CesiumCanvas";
import canvas from "@/shared/cesium/CesiumCanvas.module.scss";
import { ActionButtons, CesiumReference, CesiumStatus } from "@/shared/cesium/CesiumControls";
import { useCesiumViewer } from "@/shared/cesium/useCesiumViewer";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { example } from "./meta";
import { setup } from "./setup";
import { ProfileChart } from "./ProfileChart";

export default function TerrainProfilePage(): React.JSX.Element {
  const viewer = useCesiumViewer(setup);
  return (
    <CesiumCanvas key={viewer.revision} name={example.name} viewer={viewer} onReset={viewer.reset}>
      <ExampleOverlay classNames={{ overlay: canvas.stacked }} engine="Cesium" {...example} status={viewer.message} onReset={viewer.reset}
        reference={<CesiumReference />}>
        <ActionButtons viewer={viewer} actions={viewer.session?.actions} />
      </ExampleOverlay>
      {viewer.session?.chart && !viewer.error && <ProfileChart chart={viewer.session.chart} />}
      <CesiumStatus loading={viewer.loading} error={viewer.error} />
    </CesiumCanvas>
  );
}
