import { ObjectPicker, Option, Playback, Range, Settings, TargetPopup, ViewButtons } from "@/shared/threejs/lab/SceneControls";
import type { SceneOptions } from "@/shared/threejs/lab/types";
import { useScene } from "@/shared/threejs/lab/useScene";
import styles from "@/shared/threejs/lab/player.module.scss";
import { applyProfile, keys, profiles } from "./flow";
import { example } from "./meta";
import { createModel } from "./model";

const views = ["全景", "泄洪", "库区", "启闭机", "厂房"];
const initial = {
  profile: 0,
  level: profiles[0].level,
  gate1: profiles[0].gates[0],
  gate2: profiles[0].gates[1],
  gate3: profiles[0].gates[2],
};
const options: SceneOptions<typeof initial> = {
  title: example.name, initial, create: createModel,
  near: .45, far: 4350, minDistance: 2.6,
};

export default function HydroWorksExample(): React.JSX.Element {
  const scene = useScene(options);
  const { values, update, target, host, header, footer } = scene;

  function selectProfile(profile: number): void {
    const next = { ...values, profile };
    applyProfile(profile, next);
    update(next);
  }

  return (
    <section data-lab="HYDRO WORKS" className={styles.stage} aria-label={example.name}>
      <div className={styles.canvas} ref={host} onPointerDown={(): void => scene.setPanel(null)} />
      <TargetPopup scene={scene}>
        <strong>{target?.name}</strong><p>{target?.note}</p>
      </TargetPopup>
      <header ref={header}>
        <div className={styles.heading}><h1>{example.name}</h1><small>HYDRO WORKS</small></div>
        <ObjectPicker scene={scene} />
        <ViewButtons scene={scene} views={views} />
      </header>
      <footer ref={footer}>
        <Settings scene={scene}>
          <Option label="工况" value={values.profile} options={profiles.map((item: typeof profiles[number]): string => item.label)}
            onChange={selectProfile} />
          <Range label="水位" value={values.level} min={137} max={146} step={.1} unit="m"
            onChange={(level: number): void => update({ level })} />
          {keys.map((key: typeof keys[number], i: number): React.JSX.Element => (
            <Range key={key} label={(i + 1) + " 号闸"} value={values[key]} unit="%"
              onChange={(opening: number): void => update({ [key]: opening })} />
          ))}
        </Settings>
        <Playback scene={scene} />
      </footer>
    </section>
  );
}
