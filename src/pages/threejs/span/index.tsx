import { ObjectPicker, Option, Playback, Range, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["跨海全景", "桥塔", "车行", "索力", "振型"];
const initial = { traffic: 84, wind: 16, mode: 0, measure: 0, night: 0 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  start: 12, near: .088, far: 1880, minDistance: 1.2, lens: [1, .24, .88],
};

export default function SpanExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  return (
    <section data-lab="SEA CROSSING" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>SEA CROSSING</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Range label="车流" value={values.traffic} max={120} unit="辆"
            onChange={(traffic: number): void => update({ traffic }, scene.view)} />
          <Range label="风速" value={values.wind} max={45} unit="m/s"
            onChange={(wind: number): void => update({ wind }, scene.view)} />
          <Option label="振型" value={values.mode} options={["一阶", "二阶", "三阶"]}
            onChange={(mode: number): void => update({ mode }, 4)} />
          <Range label="测点" value={values.measure} min={-54} max={54} step={9}
            onChange={(measure: number): void => update({ measure }, 3)} />
          <Option label="光照" value={values.night} options={["日间", "夜间"]}
            onChange={(night: number): void => update({ night }, scene.view)} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
