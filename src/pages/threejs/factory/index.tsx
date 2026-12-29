import { ObjectPicker, Option, Playback, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["全厂", "冷却塔", "生产区", "管廊", "俯视"];
const initial = { mode: 0, scan: 1, fans: 1 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  near: .6, far: 1800, minDistance: 5, lens: [.86, .22, 1.15],
};

export default function FactoryExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  return (
    <section data-lab="INDUSTRIAL PLANT" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>INDUSTRIAL PLANT</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="外观" value={values.mode} options={["日景", "夜景", "白模"]}
            onChange={(mode: number): void => update({ mode })} />
          <Option label="扫光" value={values.scan} options={["关闭", "开启"]}
            onChange={(scan: number): void => update({ scan })} />
          <Option label="风机" value={values.fans} options={["停机", "运行"]}
            onChange={(fans: number): void => update({ fans })} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
