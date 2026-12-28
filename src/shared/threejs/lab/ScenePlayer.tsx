import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/shared/components/Icon";
import type { Control, SceneSpec, State, Target } from "./types";
import { createViewer, clockText, initialState, type Viewer } from "./viewer";
import styles from "./player.module.scss";

export interface ScenePlayerProps { spec: SceneSpec }

export function ScenePlayer({ spec }: ScenePlayerProps): React.JSX.Element {
  const host = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null), line = useRef<SVGLineElement>(null);
  const top = useRef<HTMLElement>(null), bottom = useRef<HTMLElement>(null);
  const picker = useRef<HTMLButtonElement>(null), slider = useRef<HTMLInputElement>(null);
  const label = useRef<HTMLOutputElement>(null), viewer = useRef<Viewer | null>(null);
  const [state, setState] = useState((): State => initialState(spec, true));
  const [targets, setTargets] = useState<Target[]>([]);
  const [menu, setMenu] = useState(false), [expanded, setExpanded] = useState(false);
  const { timeline } = spec;
  const target = state.selected === null ? undefined : targets[state.selected];
  const play = state.paused ? "播放" : "暂停";

  useLayoutEffect((): (() => void) => {
    const instance = createViewer(host.current!, spec, {
      card: card.current!, marker: marker.current!, line: line.current!, top: top.current!, bottom: bottom.current!,
    }, setState, slider.current, label.current);
    viewer.current = instance;
    setTargets(instance.targets);
    return (): void => { instance.dispose(); viewer.current = null; };
  }, [spec]);

  function dismiss(): void {
    setMenu(false);
    setExpanded(false);
  }
  useLayoutEffect((): (() => void) => {
    function key(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        if (!menu && !expanded) viewer.current?.choose(null);
        dismiss();
        picker.current?.focus({ preventScroll: true });
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat ||
        (event.target instanceof HTMLElement && event.target.closest("input,textarea,button,a,[contenteditable]"))) return;
      if (event.code === "Space") { event.preventDefault(); viewer.current?.toggle(); }
      if (event.code === "KeyR") viewer.current?.reset();
    }
    window.addEventListener("keydown", key);
    return (): void => window.removeEventListener("keydown", key);
  }, [menu, expanded]);

  function control(c: Control): React.JSX.Element {
    const { options, key } = c, value = state.values[key];
    if (options) {
      const next = (value + 1) % options.length;
      return <button key={key} className={styles.option} data-on={value !== 0}
        title={"切换至" + options[next]} onClick={(): void => viewer.current?.change(key, next)}>
        <span>{c.label}</span>{options[value]}<i aria-hidden="true">›</i>
      </button>;
    }
    return <label key={key} className={styles.range}>
      <span>{c.label} <b>{value}{c.unit}</b></span>
      <input aria-label={c.label} type="range" min={c.min ?? 0} max={c.max ?? 100} step={c.step ?? 1} value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>): void => viewer.current?.change(key, e.target.valueAsNumber)} />
    </label>;
  }

  return <section data-lab={spec.english} className={styles.stage} aria-label={spec.title}>
    <div className={styles.canvas} ref={host} onPointerDown={dismiss} />
    <svg className={styles.line} aria-hidden="true"><line ref={line} /></svg>
    <div className={styles.marker} ref={marker} />
    <div role="dialog" aria-label={target?.name} ref={card} className={styles.card} hidden={!target}>
      <button aria-label="关闭详情" onClick={(): void => viewer.current?.choose(null)}><Icon name="close" /></button>
      <strong>{target?.name}</strong><p>{target?.note}</p>
    </div>
    <header ref={top}>
      <div className={styles.heading}><h1>{spec.title}</h1><small>{spec.english}</small></div>
      <div className={styles.picker}>
        <button ref={picker} aria-label="选择对象" aria-expanded={menu} title="选择对象"
          onClick={(): void => { setMenu(!menu); setExpanded(false); }}><Icon name="parts" />选择对象</button>
        {menu && <div className={styles.list} role="group" aria-label="场景对象">
          {targets.map((item: Target, i: number): React.JSX.Element => <button key={item.name} aria-pressed={state.selected === i}
            onClick={(): void => { viewer.current?.choose(i); setMenu(false); picker.current?.focus(); }}>
            {item.name}</button>)}
        </div>}
      </div>
      <div className={styles.views}>
        <nav aria-label="观察视角">{spec.views.map((name: string, i: number): React.JSX.Element =>
          <button key={name} aria-pressed={state.view === i} onClick={(): void => { dismiss(); viewer.current?.view(i); }}>
            <Icon name={i === 0 ? "isolate" : i === 1 ? "expand" : i === 2 ? "orbit" : i === 3 ? "wire" : "shell"} />{name}
          </button>)}</nav>
        <button aria-label="复位" title="复位" onClick={(): void => { dismiss(); viewer.current?.reset(); }}><Icon name="reset" /></button>
      </div>
    </header>
    <footer ref={bottom}>
      <button className={styles.fold} aria-expanded={expanded}
        onClick={(): void => { setExpanded(!expanded); setMenu(false); }}><Icon name="flow" />操作</button>
      <div className={styles.settings} data-expanded={expanded}>{spec.controls.map(control)}</div>
      <button className={styles.play} aria-label={play} title={play} onClick={(): void => viewer.current?.toggle()}>
        <Icon name={state.paused ? "play" : "pause"} />
      </button>
      {timeline && <div className={styles.timeline}>
        <output ref={label}>{clockText(state.t)}</output>
        <div>
          <input type="range" ref={slider} aria-label={timeline.unit === "s" ? "时间轴" : timeline.unit}
            min={timeline.min} max={timeline.max} step=".01" defaultValue={state.t}
            onInput={(e: React.FormEvent<HTMLInputElement>): void => viewer.current?.seek(e.currentTarget.valueAsNumber)} />
          {timeline.cues?.map(([time, name]: [number, string]): React.JSX.Element =>
            <button key={time} aria-label={name} title={name} onClick={(): void => viewer.current?.seek(time)}
              style={{ left: ((time - timeline.min) / (timeline.max - timeline.min)) * 100 + "%" }} />)}
        </div>
        <span>{clockText(timeline.max)}</span>
      </div>}
      <button title="重新开始" aria-label="重新开始" onClick={(): void => viewer.current?.seek(timeline?.min ?? 0)}>
        <Icon name="reset" />
      </button>
    </footer>
  </section>;
}
