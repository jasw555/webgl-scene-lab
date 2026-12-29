import { ObjectPicker, Option, Playback, Range, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { modes, setControl, setView } from "./slice";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["体绘制", "顶视", "正视", "侧视", "斜切"];
const initial = { mode: 0, depth: 0, az: 20, tilt: 18, density: 34 };
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  far: 130, minDistance: 1.5, lens: [.97, .18, 0],
  onView: setView,
};

export default function TomogramExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  function changeSection(key: "depth" | "az" | "tilt", value: number): void {
    const next = { ...values, [key]: value };
    setControl(key, next);
    update(next);
  }

  return (
    <section data-lab="VOLUMETRIC INSPECTION" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>VOLUMETRIC INSPECTION</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="模式" value={values.mode} options={modes}
            onChange={(mode: number): void => update({ mode })} />
          <Range label="截面偏移" value={values.depth} min={-31} max={31} step={.5} unit="mm"
            onChange={(depth: number): void => changeSection("depth", depth)} />
          <Range label="方位角" value={values.az} min={-180} max={180} unit="°"
            onChange={(az: number): void => changeSection("az", az)} />
          <Range label="仰角" value={values.tilt} min={-90} max={90} unit="°"
            onChange={(tilt: number): void => changeSection("tilt", tilt)} />
          <Range label="吸收强度" value={values.density} min={2} unit="%"
            onChange={(density: number): void => update({ density })} />
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
