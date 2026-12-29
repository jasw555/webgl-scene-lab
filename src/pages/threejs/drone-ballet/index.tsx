import { ObjectPicker, Option, Playback, Range, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["江畔", "侧幕", "穹顶", "单灯", "远景"];
const initial = { glow: 82, follow: 0 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  minDistance: .5, lens: [.86, .48, 0],
  timeline: { min: 0, max: 40, rate: 1, unit: "s",
    cues: [[0, "蓝鲸出水"], [10, "蝶翼绽放"], [20, "星环漫游"], [30, "无限交织"]] },
};

export default function DroneBalletExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  return (
    <section data-lab="DRONE BALLET" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>DRONE BALLET</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Range label="亮度" value={values.glow} unit="%"
            onChange={(glow: number): void => update({ glow })} />
          <Option label="航迹" value={values.follow} options={["隐藏", "显示"]}
            onChange={(follow: number): void => update({ follow })} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
