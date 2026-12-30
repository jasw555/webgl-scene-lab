import { useSyncExternalStore } from "react";
import { CesiumCanvas } from "@/shared/cesium/CesiumCanvas";
import { SliderField } from "@/shared/cesium/CesiumControls";
import { useCesiumViewer } from "@/shared/cesium/useCesiumViewer";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { Icon } from "@/shared/components/Icon";
import { example } from "./meta";
import { setup, type WindSession } from "./setup";
import { layers, type Layer } from "./field";
import { palette } from "./map";
import styles from "./index.module.scss";

export interface WindControlsProps { session: WindSession }

function WindControls({ session }: WindControlsProps): React.JSX.Element {
  const { point, hour, flow, layer, replay, speed, bearing } = useSyncExternalStore(session.subscribe, session.read);
  return <div className={styles.controls}>
    <div className={styles.probe}>
      <div>
        <span>采样点</span>
        <span>{point.lon.toFixed(2)}°E · {Math.abs(point.lat).toFixed(2)}°{point.lat >= 0 ? "N" : "S"}</span>
      </div>
      <div>
        <strong>{speed.toFixed(2)} <small>m/s</small></strong>
        <span>
          {speed >= .005 && <i aria-hidden="true" style={{ transform: `rotate(${bearing}deg)` }} />}
          {speed < .005 ? "静风" : `来向 ${Number(bearing.toFixed(1)) % 360}°`}
        </span>
      </div>
    </div>
    <div className={styles.legend}>
      <div style={{ background: "linear-gradient(to right," + palette.join(",") + ")" }} />
      <span>0</span><span>14</span><span>28</span><span>42</span><span>56+</span>
    </div>
    <div className={styles.layers} role="group" aria-label="风场高度">
      {layers.map((value: Layer): React.JSX.Element =>
        <button type="button" key={value} aria-pressed={value === layer}
          onClick={(): void => session.change({ layer: value })}>{value}</button>)}
    </div>
    <div className={styles.time}>
      <button type="button" aria-label={replay ? "暂停回放" : "回放风场"} title={replay ? "暂停回放" : "回放风场"}
        onClick={(): void => session.change({ replay: !replay, hour: hour === 24 ? 0 : hour })}>
        <Icon name={replay ? "pause" : "play"} />
      </button>
      <SliderField label="模拟时刻" value={hour} min={0} max={24} step={1} unit=" h" disabled={false}
        onChange={(value: number): void => session.change({ hour: value, replay: false })} />
    </div>
    <div className={styles.tools}>
      <label>风迹动画<input type="checkbox" checked={flow} onChange={(): void => session.change({ flow: !flow })} /></label>
      <button type="button" onClick={session.focus}>定位风眼</button>
    </div>
  </div>;
}

export default function WindFieldPage(): React.JSX.Element {
  const viewer = useCesiumViewer(setup, { scene3DOnly: true });
  return <CesiumCanvas key={viewer.revision} name={example.name} viewer={viewer} onReset={viewer.reset}>
    <ExampleOverlay engine="Cesium" {...example} onReset={viewer.reset}>
      {viewer.session && !viewer.error && <WindControls session={viewer.session} />}
    </ExampleOverlay>
  </CesiumCanvas>;
}
