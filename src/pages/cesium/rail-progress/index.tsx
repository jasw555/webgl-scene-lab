import { useSyncExternalStore } from "react";
import { CesiumCanvas } from "@/shared/cesium/CesiumCanvas";
import { SliderField } from "@/shared/cesium/CesiumControls";
import { useCesiumViewer } from "@/shared/cesium/useCesiumViewer";
import { Icon } from "@/shared/components/Icon";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { example } from "./meta";
import { setup, type RailSession } from "./setup";
import { endDay, modes, phases, progress, sections, spanCount, totals, type Display, type Milestone } from "./schedule";
import styles from "./index.module.scss";

export interface RailControlsProps { session: RailSession }

function RailControls({ session }: RailControlsProps): React.JSX.Element {
  const { day, selected, playing, mode } = useSyncExternalStore(session.subscribe, session.read);
  const { plan, actual } = totals(selected, day);
  const delta = actual - plan;
  const comparison = delta === 0 ? "同步" : (delta < 0 ? "滞后 " : "提前 ") + Math.abs(delta) + " 项";
  return <div className={styles.controls}>
    <div className={styles.modes} role="group" aria-label="施工显示方式">
      {modes.map((value: Display): React.JSX.Element =>
        <button type="button" key={value} aria-pressed={mode === value}
          onClick={(): void => session.change({ mode: value })}>{value}</button>)}
    </div>
    <div className={styles.time}>
      <button type="button" aria-label={playing ? "暂停施工" : "播放施工"} title={playing ? "暂停施工" : "播放施工"}
        onClick={(): void => session.change({ playing: !playing, day: day === endDay ? 0 : day })}>
        <Icon name={playing ? "pause" : "play"} />
      </button>
      <SliderField label="施工日" value={day} min={0} max={endDay} step={1} unit={" / " + endDay} disabled={false}
        onChange={(value: number): void => session.change({ day: value, playing: false })} />
    </div>
    <div className={styles.list} role="group" aria-label="选择标段">
      {sections.map((title: string, index: number): React.JSX.Element => <button type="button" key={title} aria-label={title}
        aria-pressed={index === selected} title={title} onClick={(): void => session.select(index)}>0{index + 1}</button>)}
    </div>
    <div className={styles.detail}>
      <div><strong>0{selected + 1} · {sections[selected]}</strong>
        <span data-delay={delta < 0}>{comparison}</span></div>
      <table aria-label="标段施工进度">
        <thead><tr><th>工序</th><th>计划</th><th>实际</th></tr></thead>
        <tbody>
          {progress(selected, day).map((stage: Milestone, index: number): React.JSX.Element => <tr key={phases[index]}>
            <th scope="row">{phases[index]}</th><td>{stage.plan} / {spanCount}</td>
            <td data-delay={stage.actual < stage.plan}>{stage.actual} / {spanCount}</td>
          </tr>)}
        </tbody>
      </table>
      {mode === "对比" && <p><i /> 橙色斜纹表示到期未完成的构件</p>}
    </div>
    <div className={styles.actions}>
      <button type="button" onClick={session.focus}>聚焦标段</button>
      <button type="button" onClick={session.overview}>线路总览</button>
    </div>
  </div>;
}

export default function RailProgressPage(): React.JSX.Element {
  const viewer = useCesiumViewer(setup, { scene3DOnly: true });
  return <CesiumCanvas key={viewer.revision} name={example.name} viewer={viewer} onReset={viewer.reset}>
    <ExampleOverlay engine="Cesium" {...example} onReset={viewer.reset}>
      {viewer.session && !viewer.error && <RailControls session={viewer.session} />}
    </ExampleOverlay>
  </CesiumCanvas>;
}
