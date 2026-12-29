import { ObjectPicker, Option, Playback, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["全港总览", "泊位", "吊装跟随", "无人运输", "堆场"];
const initial = { night: 0, crane: 1, heat: 0 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  start: 16, near: .14, far: 2800, minDistance: 4, lens: [.9, .2, 1],
  timeline: { min: 0, max: 116, rate: 1, unit: "s",
    cues: [[5, "起吊"], [27, "交接"], [43, "运输"], [75, "接箱"], [102, "落位"]] },
};

export default function TideportExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  return (
    <section data-lab="AUTOMATED PORT" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>AUTOMATED PORT</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="光照" value={values.night} options={["黄昏", "夜间"]}
            onChange={(night: number): void => update({ night }, scene.view)} />
          <Option label="岸桥" value={values.crane} options={["01", "02", "03"]}
            onChange={(crane: number): void => update({ crane }, 2)} />
          <Option label="堆场" value={values.heat} options={["原色", "占用热区"]}
            onChange={(heat: number): void => update({ heat }, 4)} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
