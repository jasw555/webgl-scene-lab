import { ObjectPicker, Option, Playback, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import local from "./index.module.scss";
import { example } from "./meta";
import { createModel } from "./model";
import { period } from "./process";

const views = ["全景", "抓斗", "炉膛", "蒸汽", "烟气"];
const initial = { casing: 0, flow: 1 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  near: .07, far: 220, minDistance: 2, lens: [.91, .16, .8],
  timeline: { min: 0, max: period, rate: 1, unit: "s", cues: [[3.65, "抓取"], [11.85, "投料"]] },
};

export default function WasteToEnergyExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;
  function setView(id: number): void {
    scene.setPanel(null);
    if (id === 3 || id === 4) update({ flow: 1, casing: 0 }, id, 0);
    else if (id === 2) update({ casing: 0 }, id);
    else scene.setView(id);
  }
  return (
    <section data-lab="WASTE TO ENERGY" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
        {target?.name === "余热锅炉" && (
          <div className={local.routes}>
            <button onClick={(): void => setView(3)}>跟随蒸汽</button>
            <button onClick={(): void => setView(4)}>跟随烟气</button>
          </div>
        )}
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>WASTE TO ENERGY</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={{ view: scene.view, setView, reset: scene.reset }} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="炉体" value={values.casing} options={["剖开", "合拢"]}
            onChange={(casing: number): void => update({ casing })} />
          <Option label="流向" value={values.flow} options={["隐藏", "显示"]}
            onChange={(flow: number): void => update({ flow })} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
