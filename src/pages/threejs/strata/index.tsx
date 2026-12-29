import { ObjectPicker, Option, Playback, Range, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["山体剖面", "井口", "矿车跟拍", "通风网络", "围岩应力"];
const initial = { slice: 10.1, angle: 0, level: 1, fan: 73, load: 74 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  start: 15, near: .04, far: 1750, minDistance: 1.6, lens: [1.03, .216, 1.32],
};

export default function StrataExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;
  const sectionView = scene.view === 4 ? 4 : 0;

  return (
    <section data-lab="STRATA MINE" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>STRATA MINE</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Range label="切面" value={values.slice} min={-34} max={42} step={.1} unit="m"
            onChange={(slice: number): void => update({ slice }, sectionView)} />
          <Range label="倾角" value={values.angle} min={-45} max={45} unit="°"
            onChange={(angle: number): void => update({ angle }, sectionView)} />
          <Option label="矿层" value={values.level} options={["上层", "中层", "下层"]}
            onChange={(level: number): void => update({ level }, 2)} />
          <Range label="风量" value={values.fan} min={0} unit="%"
            onChange={(fan: number): void => update({ fan }, 3)} />
          <Range label="载荷" value={values.load} unit="%"
            onChange={(load: number): void => update({ load }, 4)} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
