import type { ReactNode } from "react";
import { Icon } from "@/shared/components/Icon";
import { clockText } from "./viewer";
import type { SceneControls } from "./useScene";
import type { Target } from "./types";
import styles from "./player.module.scss";

export interface PopupProps {
  scene: Pick<SceneControls, "card" | "line" | "marker" | "target" | "choose">;
  children: ReactNode;
}

export function TargetPopup({ scene, children }: PopupProps): React.JSX.Element {
  const { line, marker, card } = scene;
  return <>
    <svg className={styles.line} aria-hidden="true"><line ref={line} /></svg>
    <div className={styles.marker} ref={marker} />
    <div role="dialog" aria-label={scene.target?.name} ref={card} className={styles.card} hidden={!scene.target}>
      <button aria-label="关闭详情" onClick={(): void => scene.choose(null)}><Icon name="close" /></button>
      {children}
    </div>
  </>;
}

export interface ObjectPickerProps {
  scene: Pick<SceneControls, "picker" | "panel" | "setPanel" | "targets" | "target" | "choose">;
}

export function ObjectPicker({ scene }: ObjectPickerProps): React.JSX.Element {
  const { picker } = scene;
  const open = scene.panel === "objects";
  return <div className={styles.picker}>
    <button ref={picker} aria-label="选择对象" aria-expanded={open} title="选择对象"
      onClick={(): void => scene.setPanel(open ? null : "objects")}><Icon name="parts" />选择对象</button>
    {open && <div className={styles.list} role="group" aria-label="场景对象">
      {scene.targets.map((target: Target, i: number): React.JSX.Element => <button key={target.name}
        aria-pressed={scene.target === target} onClick={(): void => {
          scene.choose(i);
          scene.setPanel(null);
          picker.current?.focus();
        }}>{target.name}</button>)}
    </div>}
  </div>;
}

export interface ViewButtonsProps {
  scene: Pick<SceneControls, "view" | "setView" | "reset">;
  views: string[];
}

const icons = ["isolate", "expand", "orbit", "wire", "shell"] as const;

export function ViewButtons({ scene, views }: ViewButtonsProps): React.JSX.Element {
  return <div className={styles.views}>
    <nav aria-label="观察视角">{views.map((name: string, i: number): React.JSX.Element =>
      <button key={name} aria-pressed={scene.view === i} onClick={(): void => scene.setView(i)}>
        <Icon name={icons[i] ?? "shell"} />{name}
      </button>)}</nav>
    <button aria-label="复位" title="复位" onClick={scene.reset}><Icon name="reset" /></button>
  </div>;
}

export interface SettingsProps {
  scene: Pick<SceneControls, "panel" | "setPanel">;
  children: ReactNode;
}

export function Settings({ scene, children }: SettingsProps): React.JSX.Element {
  const open = scene.panel === "settings";
  return <>
    <button className={styles.fold} aria-expanded={open}
      onClick={(): void => scene.setPanel(open ? null : "settings")}><Icon name="flow" />操作</button>
    <div className={styles.settings} data-expanded={open}>{children}</div>
  </>;
}

export interface OptionProps {
  label: string;
  options: string[];
  value: number;
  onChange(value: number): void;
}

export function Option({ label, value, options, onChange }: OptionProps): React.JSX.Element {
  const next = (value + 1) % options.length;
  return <button className={styles.option} data-on={value !== 0}
    title={"切换至" + options[next]} onClick={(): void => onChange(next)}>
    <span>{label}</span>{options[value]}<i aria-hidden="true">›</i>
  </button>;
}

export interface RangeProps extends Omit<OptionProps, "options"> {
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export function Range({ label, value, min = 0, max = 100, step = 1, unit, onChange }: RangeProps): React.JSX.Element {
  return <label className={styles.range}>
    <span>{label} <b>{value}{unit}</b></span>
    <input aria-label={label} type="range" min={min} max={max} step={step} value={value}
      onChange={(event: React.ChangeEvent<HTMLInputElement>): void => onChange(event.currentTarget.valueAsNumber)} />
  </label>;
}

export interface PlaybackProps {
  scene: Pick<SceneControls, "paused" | "toggle" | "time" | "label" | "slider" | "timeline" | "seek">;
}

export function Playback({ scene }: PlaybackProps): React.JSX.Element {
  const { paused, timeline, slider, label } = scene;
  const play = paused ? "播放" : "暂停";
  return <>
    <button className={styles.play} aria-label={play} title={play} onClick={scene.toggle}>
      <Icon name={paused ? "play" : "pause"} />
    </button>
    {timeline && <div className={styles.timeline}>
      <output ref={label}>{clockText(scene.time)}</output>
      <div>
        <input type="range" ref={slider} aria-label={timeline.unit === "s" ? "时间轴" : timeline.unit}
          min={timeline.min} max={timeline.max} step=".01" defaultValue={scene.time}
          onInput={(e: React.FormEvent<HTMLInputElement>): void => scene.seek(e.currentTarget.valueAsNumber)} />
        {timeline.cues?.map(([time, name]: [number, string]): React.JSX.Element =>
          <button key={time} aria-label={name} title={name} onClick={(): void => scene.seek(time)}
            style={{ left: ((time - timeline.min) / (timeline.max - timeline.min)) * 100 + "%" }} />)}
      </div>
      <span>{clockText(timeline.max)}</span>
    </div>}
    <button title="重新开始" aria-label="重新开始" onClick={(): void => scene.seek(timeline?.min ?? 0)}>
      <Icon name="reset" />
    </button>
  </>;
}
