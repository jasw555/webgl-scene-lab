import { ObjectPicker, Option, Playback, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["镜场总览", "定日镜", "吸热塔", "储热罐", "鸟瞰"];
const initial = { beams: 1, paths: 1 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  start: 955, near: .045, far: 950, minDistance: 1, lens: [.96, .34, .81],
  timeline: { min: 360, max: 1380, rate: 18, unit: "时刻",
    cues: [[430, "清晨"], [720, "正午"], [1055, "落日"], [1194, "夜间"]] },
};

export default function HeliostatExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  return (
    <section data-lab="SOLAR THERMAL" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>SOLAR THERMAL</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="聚光" value={values.beams} options={["关闭", "开启"]}
            onChange={(beams: number): void => update({ beams })} />
          <Option label="盐路" value={values.paths} options={["隐藏", "显示"]}
            onChange={(paths: number): void => update({ paths })} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
