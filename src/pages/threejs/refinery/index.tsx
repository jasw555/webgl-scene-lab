import { ObjectPicker, Option, Playback, Range, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["装置", "塔顶", "塔盘", "管路", "进料"];
const initial = { feed: 1, ratePct: 100, casing: 0, bubbles: 1, stream: 1, cut: 2 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  minDistance: .5, lens: [.84, .31, 1.1],
};

export default function RefineryExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  return (
    <section data-lab="FRACTIONATION" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>FRACTIONATION</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="原油" value={values.feed} options={["轻质", "中质", "重质"]}
            onChange={(feed: number): void => update({ feed })} />
          <Range label="进料" value={values.ratePct} min={30} max={150} unit="%"
            onChange={(ratePct: number): void => update({ ratePct })} />
          <Option label="塔身" value={values.casing} options={["剖开", "合拢"]}
            onChange={(casing: number): void => update({ casing })} />
          <Option label="气泡" value={values.bubbles} options={["隐藏", "显示"]}
            onChange={(bubbles: number): void => update({ bubbles })} />
          <Option label="流向" value={values.stream} options={["隐藏", "显示"]}
            onChange={(stream: number): void => update({ stream })} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
