import { useEffect, useMemo, useReducer, useRef, useState, type ChangeEvent } from "react";
import { Canvas } from "@react-three/fiber";
import { DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { useSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { Icon } from "@/shared/components/Icon";
import { PipeScene } from "./PipeScene";
import { branches, types, type View } from "./network";
import { change, initialState, views, type Target } from "./state";
import styles from "./index.module.scss";

const modes: View[] = [0, 1, 2, 3, 4];
const symbols = [
  "M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  "M2 21h20M4 21V8h6v13m0-16 8-3v19m-4-5v-2m0-3V9M7 12v4",
  "M8 6h9a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h9M7 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm14 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  "M3 18a10 10 0 1 1 18 0Zm9-6 4-4M6 12h1m10 0h1M12 5v1",
  "M12 2C9 6 5 10 5 14a7 7 0 0 0 14 0c0-4-4-8-7-12ZM9 14a3 3 0 0 0 3 3",
];
interface Slider { key: "lift" | "demand" | "rain"; title: string; min: number; max: number; step: number; unit: string }
const sliders: Partial<Record<View, Slider>> = {
  0: { key: "lift", title: "街区抬升", min: 0, max: 12, step: .1, unit: "m" },
  3: { key: "demand", title: "给水需求", min: 30, max: 150, step: 1, unit: "%" },
  4: { key: "rain", title: "降雨强度", min: 0, max: 100, step: 1, unit: "mm/h" },
};
const linked = ["查看泵房", "查看街区", "查看调蓄池"];
const related: View[] = [3, 1, 4];

function SubterraExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const motion = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motion.matches);
  const [s, dispatch] = useReducer(change, reduced, initialState);
  const register = useSceneDisposal();
  const popup = useRef<HTMLDivElement>(null), leader = useRef<SVGLineElement>(null);
  const reading = useRef<HTMLSpanElement>(null), markers = useRef<HTMLDivElement>(null);
  const elements = useMemo(() => ({ popup, leader, reading, markers }), []);
  const { selected, view, zone } = s;
  const slider = sliders[view];
  const pick = (id: Target): void => dispatch({ type: "pick", id });
  const show = (mode: View): void => dispatch({ type: "view", view: mode });
  const toggle = (key: "flow" | "labels" | "tour" | "running"): void => dispatch({ type: "toggle", key });
  const title = view === 2 ? branches[zone][1] + " · " + types[selected][0] : views[view];
  const feature = view === 3 ? "跟踪给水支路" : "跟踪回用支路";

  useEffect((): (() => void) => {
    function update(): void {
      setReduced(motion.matches);
      if (motion.matches) dispatch({ type: "pause" });
    }
    function key(event: KeyboardEvent): void {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "Escape") dispatch({ type: "escape" });
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "Home") {
        event.preventDefault();
        dispatch({ type: "reset", reduced: motion.matches });
      }
      if (view === 2 && (event.key === "PageUp" || event.key === "PageDown")) {
        event.preventDefault();
        const next = (zone + (event.key === "PageUp" ? -1 : 1) + branches.length) % branches.length;
        dispatch({ type: "pick", id: selected * branches.length + next });
      }
    }
    motion.addEventListener("change", update);
    window.addEventListener("keydown", key);
    return (): void => {
      motion.removeEventListener("change", update);
      window.removeEventListener("keydown", key);
    };
  }, [motion, selected, zone, view]);

  return <section className={styles.stage} aria-label="地下管网" data-layer={selected}>
    <Canvas frameloop="demand" camera={{ fov: 40, near: .12, far: 2000, position: [38, 40, 90] }}
      events={createCanvasEvents} dpr={[1, 1.5]} gl={DEFAULT_CANVAS_GL}
      onCreated={({ gl }): void => { gl.domElement.setAttribute("aria-label", "地下管网，点选管线追踪支路，拖动旋转，滚轮缩放"); }}
      fallback={<div role="alert">无法启动 WebGL。<button onClick={onReset}>重试</button></div>}>
      <PipeScene register={register} state={s} reduced={reduced} dispatch={dispatch} elements={elements} />
    </Canvas>
    <div className={styles.shade} />
    <div className={styles.markers} ref={markers}>
      <button onClick={(): void => pick("pump")}>供水泵房</button>
      <button onClick={(): void => pick("basin")}>调蓄池</button>
      {branches.map(([, name], i: number) => <button key={name}
        onClick={(): void => pick(selected * branches.length + i)}>{name}</button>)}
    </div>
    <svg className={styles.line} aria-hidden="true"><line ref={leader} /></svg>
    <div className={styles.popup} ref={popup} role="dialog" hidden={!s.popup} aria-label={title}>
      <button className={styles.close} aria-label="关闭详情" onClick={(): void => dispatch({ type: "close" })}><Icon name="close" /></button>
      <h2>{title}</h2>
      <span ref={reading} />
      {view === 2 && <p>{selected === 2 ? "街区支管 → 回用环管" : "输送环管 → 街区支管"}</p>}
      <button className={styles.link} onClick={(): void => view === 2 ? show(related[selected]) : pick(view === 3 ? 0 : 10)}>
        <Icon name="isolate" />{view === 2 ? linked[selected] : feature}
      </button>
    </div>
    <header className={styles.header}>
      <div className={styles.heading}><h1>地下管网</h1><span>UTILITY NETWORK</span></div>
      <div className={styles.layers} role="group" aria-label="管线系统">
        {types.map(([name], k: number) => <button key={name} data-pipe={k}
          aria-pressed={view >= 2 && selected === k} onClick={(): void => pick(k * branches.length + zone)}>
          <i />{name}</button>)}
      </div>
      <div className={styles.tools}>
        <button title="管线流向" aria-label="管线流向" aria-pressed={s.flow} onClick={(): void => toggle("flow")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h14m-4-4 4 4-4 4m8 8H7m4-4-4 4 4 4" /></svg>
        </button>
        <button title="空间标注" aria-label="空间标注" aria-pressed={s.labels} onClick={(): void => toggle("labels")}><Icon name="labels" /></button>
        <button title={s.running ? "暂停" : "播放"} aria-label={s.running ? "暂停" : "播放"}
          onClick={(): void => toggle("running")}><Icon name={s.running ? "pause" : "play"} /></button>
        <button title="复位" aria-label="复位" onClick={(): void => dispatch({ type: "reset", reduced })}><Icon name="reset" /></button>
      </div>
    </header>
    <div className={styles.dock}>
      {slider && <label className={styles.slider}>
        {slider.title}
        <input type="range" aria-label={slider.title} min={slider.min} max={slider.max} step={slider.step} value={s[slider.key]}
          onChange={(e: ChangeEvent<HTMLInputElement>): void => dispatch({ type: "slider", key: slider.key, value: e.currentTarget.valueAsNumber })} />
        <output>{s[slider.key]} {slider.unit}</output>
      </label>}
      {view === 2 && <div className={styles.zones} role="group" aria-label="分区支路">
        {branches.map(([, name], i: number) => <button key={name} aria-pressed={i === zone}
          onClick={(): void => pick(selected * branches.length + i)}>{name}</button>)}
      </div>}
      <nav aria-label="场景视角" className={styles.views}>
        {modes.map((i: View) => <button key={i} aria-pressed={view === i} onClick={(): void => show(i)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={symbols[i]} /></svg>{views[i]}
        </button>)}
        <button aria-pressed={s.tour} onClick={(): void => toggle("tour")}><Icon name="orbit" />巡航</button>
      </nav>
    </div>
  </section>;
}

export default function SubterraPage(): React.JSX.Element {
  return <ResettableScene scene={SubterraExample} />;
}
