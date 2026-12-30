import { useEffect, useState } from "react";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { ActionButton, NumberControl, ToggleControl } from "@/shared/threejs/ExampleControls";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { GlassStage } from "./GlassStage";
import { example } from "./meta";
import styles from "./index.module.scss";

function RingExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [dispersion, setDispersion] = useState(.11);
  const [repulsion, setRepulsion] = useState(1);
  const [pulse, setPulse] = useState(0);
  const [flowing, setFlowing] = useState((): boolean => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect((): (() => void) => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = (): void => { if (media.matches) setFlowing(false); };
    media.addEventListener("change", reduce);
    return (): void => media.removeEventListener("change", reduce);
  }, []);
  return <section className={layout.container} data-example={example.id} aria-label={example.name}>
    <SceneCanvas camera={[2.5, .86, 6.6]} lighting={false} orbit={false}>
      <GlassStage dispersion={dispersion} repulsion={repulsion} flowing={flowing} pulse={pulse} />
    </SceneCanvas>
    <ExampleOverlay engine="Three.js" {...example} onReset={onReset}>
      <div className={`${layout.controls} ${styles.controls}`}>
        <NumberControl label="玻璃色散" min={0} max={.25} step={.01} value={dispersion} onChange={setDispersion} />
        <NumberControl label="拨动力度" min={0} max={2} value={repulsion} onChange={setRepulsion} />
        <ToggleControl label="自动流动" checked={flowing} onChange={setFlowing} />
        <ActionButton onClick={(): void => setPulse((last: number): number => last + 1)}>震动方阵</ActionButton>
      </div>
    </ExampleOverlay>
    <footer className={layout.footer}><i /> Three.js <span>·</span> 玻璃折射 <span>·</span> 弹性方阵</footer>
  </section>;
}

export default function GlassRingPage(): React.JSX.Element {
  return <ResettableScene scene={RingExample} />;
}
