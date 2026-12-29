import { ObjectPicker, Option, Playback, Range, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["起降跟拍", "航站全景", "机坪保障", "塔台", "机翼"];
const initial = { inbound: 0, trail: 0, night: 0, gate: 8 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  start: 34, near: .1, far: 7000, minDistance: 2, lens: [.9, .2, .72],
  timeline: { min: 0, max: 54, rate: 1, unit: "s",
    cues: [[6, "初段"], [24, "进近 / 加速"], [34, "爬升 / 滑跑"], [49, "末段"]] },
};

export default function SkyportExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  return (
    <section data-lab="INTERNATIONAL AIRPORT" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>INTERNATIONAL AIRPORT</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="航班" value={values.inbound} options={["起飞", "降落"]}
            onChange={(inbound: number): void => update({ inbound }, 0, inbound ? 19 : 24)} />
          <Option label="航迹" value={values.trail} options={["隐藏", "显示"]}
            onChange={(trail: number): void => update({ trail }, scene.view)} />
          <Option label="光照" value={values.night} options={["日间", "夜间"]}
            onChange={(night: number): void => update({ night }, scene.view)} />
          <Range label="机位" value={values.gate} min={1} max={12}
            onChange={(gate: number): void => update({ gate }, 2)} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
