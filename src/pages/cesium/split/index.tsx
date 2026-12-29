import { useState } from "react";
import { CesiumCanvas } from "@/shared/cesium/CesiumCanvas";
import { CesiumReference, CesiumStatus, SliderField } from "@/shared/cesium/CesiumControls";
import { useCesiumViewer } from "@/shared/cesium/useCesiumViewer";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { example } from "./meta";
import { initialPosition, setup } from "./setup";
import styles from "./index.module.scss";

export default function SplitPage(): React.JSX.Element {
  const viewer = useCesiumViewer(setup);
  const [position, setPosition] = useState(initialPosition);
  const reset = (): void => {
    setPosition(initialPosition);
    viewer.reset();
  };
  const move = (value: number): void => {
    viewer.run((): void => {
      viewer.session?.setPosition(value);
      setPosition(value);
    });
  };
  return (
    <CesiumCanvas key={viewer.revision} name={example.name} viewer={viewer} onReset={reset}>
      <ExampleOverlay engine="Cesium" {...example} status={viewer.message} onReset={reset}
        reference={<CesiumReference />}>
        {viewer.session && <SliderField label="卷帘位置" min={0} max={1} step={0.01}
          value={position} onChange={move} disabled={!!viewer.error} />}
      </ExampleOverlay>
      <div className={styles.splitLine} style={{ left: position * 100 + "%" }}><span>⇆</span></div>
      <CesiumStatus loading={viewer.loading} error={viewer.error} />
    </CesiumCanvas>
  );
}
