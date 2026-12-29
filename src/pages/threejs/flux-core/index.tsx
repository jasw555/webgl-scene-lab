import { useEffect, useMemo, useReducer, useRef, useState, type ChangeEvent } from "react";
import { Canvas } from "@react-three/fiber";
import { DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { useSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { Icon } from "@/shared/components/Icon";
import { CoreScene } from "./CoreScene";
import { numberOf, rackName, type View } from "./model";
import { change, initialState, views, nameOf, type State } from "./state";
import styles from "./index.module.scss";

const levels: View[] = [0, 1, 2, 3, 4];
const symbols = [
  "M12 2 2 7l10 5 10-5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  "M5 2h14v20H5zM5 8h14M5 15h14M8 5h1M8 11.5h1M8 18.5h1",
  "M2 5h20v6H2zM2 14h20v6H2zM5 8h.5M5 17h.5M14 8h5M14 17h5",
  "M5 5h14v14H5zM9 9h6v6H9zM9 1v4m6-4v4M9 19v4m6-4v4M1 9h4m-4 6h4M19 9h4m-4 6h4",
  "M13 2c.5 6-4 6-3 11-1.8-.6-2.6-2.5-2.5-4C2 14 5 22 12 22c7 0 10-8 5-13 0 1.8-.7 3-1.5 3.6C17 8 15 4 13 2Z",
];
const details = [
  "连接计算单元与高速互连通路", "围绕裸片布置的显存模组", "连接芯片、显存与电路板", "通过铜鳍片和冷却液带走热量",
];

function actionName(s: State): string {
  if (s.view === 3) return s.peel < 50 ? "揭开盖板" : "合上盖板";
  if (s.view === 2) return s.pull < 30 ? "抽出托盘" : "进入芯片";
  if (s.view === 1 && !s.aisle) return "进入服务器";
  return "进入机柜";
}

function description(s: State): string {
  if (s.view === 3) return details[s.part];
  if (s.view === 2) return s.pull < 30 ? "抽出托盘查看加速芯片" : "液冷加速模组 · 双路冷却";
  if (s.view === 1) return "八卡服务器 · 液冷托盘";
  return "10 台服务器 · 80 枚加速芯片";
}

function FluxCoreExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const motion = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motion.matches);
  const [s, send] = useReducer(change, reduced, initialState);
  const register = useSceneDisposal();
  const popup = useRef<HTMLDivElement>(null), leader = useRef<SVGLineElement>(null);
  const reading = useRef<HTMLSpanElement>(null), thermal = useRef<HTMLSpanElement>(null), pin = useRef<HTMLButtonElement>(null);
  const elements = useMemo(() => ({ popup, leader, reading, thermal, pin }), []);
  const title = nameOf(s);
  const { view, rack, slot, gpu } = s;
  const next = actionName(s);
  const inspect = (): void => send({ type: "inspect" });
  const advance = (): void => send({ type: "advance" });
  const cycle = (step: number): void => send({ type: "cycle", step });
  const toggle = (key: "running" | "tour" | "labels"): void => send({ type: "toggle", key });
  const reset = (): void => send({ type: "reset", reduced: motion.matches });
  const slider = (field: "load" | "flow" | "pull" | "peel", label: string, min: number, max: number, unit: string): React.JSX.Element =>
    <label className={styles.slider}>{label}
      <input type="range" min={min} max={max} value={s[field]} aria-label={label}
        onChange={(e: ChangeEvent<HTMLInputElement>): void => send({ type: "adjust", field, value: e.currentTarget.valueAsNumber })} />
      <output>{s[field]}{unit}</output>
    </label>;

  useEffect((): (() => void) => {
    function update(): void {
      setReduced(motion.matches);
      if (motion.matches) send({ type: "reduce" });
    }
    function key(event: KeyboardEvent): void {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "Escape") send({ type: "escape" });
      if (event.target instanceof HTMLInputElement) return;
      if (!["Home", "PageUp", "PageDown"].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Home") send({ type: "reset", reduced: motion.matches });
      else send({ type: "cycle", step: event.key === "PageUp" ? -1 : 1 });
    }
    motion.addEventListener("change", update);
    window.addEventListener("keydown", key);
    return (): void => {
      motion.removeEventListener("change", update);
      window.removeEventListener("keydown", key);
    };
  }, [motion]);

  return <section className={styles.stage} aria-label="机房到芯片">
    <Canvas frameloop="demand" camera={{ fov: 38, near: .065, far: 280, position: [20, 20, 30] }}
      events={createCanvasEvents} dpr={[1, 1.5]} gl={DEFAULT_CANVAS_GL}
      onCreated={({ gl }): void => { gl.domElement.setAttribute("aria-label", "机房到芯片，点选设备查看详情，拖动旋转，滚轮缩放"); }}
      fallback={<div role="alert">无法启动 WebGL。<button onClick={onReset}>重试</button></div>}>
      <CoreScene register={register} state={s} reduced={reduced} dispatch={send} elements={elements} />
    </Canvas>
    <div className={styles.shade} />
    <button className={styles.pin} data-side={view === 1 && !s.aisle} ref={pin} onClick={inspect} aria-label={"定位" + title}>{title}<span ref={thermal} /></button>
    <svg className={styles.line} aria-hidden="true"><line ref={leader} /></svg>
    <div className={styles.popup} ref={popup} hidden={!s.popup} role="dialog" aria-label={title}>
      <button className={styles.close} aria-label="关闭详情" onClick={(): void => send({ type: "close" })}><Icon name="close" /></button>
      <h2>{title}</h2><p>{description(s)}</p><span ref={reading} />
      <button className={styles.action} onClick={advance}>{next}<Icon name="isolate" /></button>
    </div>
    <header className={styles.header}>
      <div className={styles.heading}><h1>机房到芯片</h1><span>FLUX / COMPUTE</span></div>
      <div className={styles.selection}>
        <button aria-label="上一个对象" onClick={(): void => cycle(-1)}><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg></button>
        <button className={styles.object} onClick={inspect} aria-label={"查看" + title}>
          {view >= 1 && view <= 3 && !s.aisle && <small>{rackName(rack)}{view > 1 && " / S" + numberOf(slot)}{view > 2 && " / GPU" + numberOf(gpu)}<i>›</i></small>}
          {title}
        </button>
        <button aria-label="下一个对象" onClick={(): void => cycle(1)}><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg></button>
      </div>
      <div className={styles.tools}>
        {view !== 0 && <button aria-label="返回上级" title="返回上级" onClick={(): void => send({ type: "back" })}>
          <svg viewBox="0 0 24 24"><path d="M20 19v-4a6 6 0 0 0-6-6H4m6-6L4 9l6 6" /></svg></button>}
        <button title="空间标注" aria-label="空间标注" aria-pressed={s.labels} onClick={(): void => toggle("labels")}><Icon name="labels" /></button>
        <button title={s.running ? "暂停" : "播放"} aria-label={s.running ? "暂停" : "播放"}
          onClick={(): void => toggle("running")}><Icon name={s.running ? "pause" : "play"} /></button>
        <button title="复位" aria-label="复位" onClick={reset}><Icon name="reset" /></button>
      </div>
    </header>
    <div className={styles.dock}>
      {view === 0 && <div className={styles.legend}><span>供水管路</span><span>回水管路</span><span>数据光纤</span></div>}
      {view === 1 && <div className={styles.operation}>
        <button aria-pressed={s.aisle} onClick={(): void => send({ type: "aisle" })}><Icon name="orbit" />冷通道</button>
        {!s.popup && <button className={styles.action} onClick={advance}>{next}<Icon name="isolate" /></button>}
      </div>}
      {(view === 2 || view === 3) && <div className={styles.operation}>
        {view === 2 ? slider("pull", "托盘抽出", 0, 100, "%") : slider("peel", "盖板开度", 0, 100, "%")}
        {!s.popup && <button className={styles.action} onClick={advance}>{next}<Icon name={view === 2 ? "isolate" : s.peel < 50 ? "expand" : "collapse"} /></button>}
      </div>}
      {view === 4 && <div className={styles.operation}>
        {slider("load", "计算负载", 10, 100, "%")}{slider("flow", "循环流量", 60, 220, " m³/h")}
      </div>}
      <nav aria-label="场景视角" className={styles.views}>
        {levels.map((i: View): React.JSX.Element => <button key={i} aria-pressed={view === i} onClick={(): void => send({ type: "view", view: i })}>
          <svg viewBox="0 0 24 24"><path d={symbols[i]} /></svg>{views[i]}</button>)}
        <button aria-pressed={s.tour} onClick={(): void => toggle("tour")}><Icon name="orbit" />巡航</button>
      </nav>
    </div>
  </section>;
}

export default function FluxCorePage(): React.JSX.Element {
  return <ResettableScene scene={FluxCoreExample} />;
}
