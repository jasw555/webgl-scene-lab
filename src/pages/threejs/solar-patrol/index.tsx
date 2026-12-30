import { useEffect, useMemo, useReducer, useRef, useState, type FormEvent } from "react";
import { useSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { Canvas } from "@react-three/fiber";
import { DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { Icon } from "@/shared/components/Icon";
import { anomalies, duration, panels, ROWS, timestamp, type Panel } from "./mission";
import { change, initialState, type Action, type Subject } from "./state";
import { PatrolScene } from "./PatrolScene";
import styles from "./index.module.scss";

const rows = Array.from({ length: ROWS }, (_: unknown, index: number): string => String.fromCharCode(65 + index));

function SolarPatrolExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const motion = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motion.matches);
  const [state, dispatch] = useReducer(change, reduced, initialState);
  const [menu, setMenu] = useState(false);
  const [row, setRow] = useState(0);
  const register = useSceneDisposal();
  const popup = useRef<HTMLDivElement>(null), leader = useRef<SVGLineElement>(null);
  const image = useRef<HTMLCanvasElement>(null), reading = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLInputElement>(null), clock = useRef<HTMLTimeElement>(null);
  const markers = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLButtonElement>(null), close = useRef<HTMLButtonElement>(null);
  const elements = useMemo(() => ({ popup, leader, image, reading, progress, clock, markers }), []);
  const { selected, running, view, beam, thermal, speed } = state;
  const panel = typeof selected === "number" ? panels[selected] : undefined;
  const send = (action: Action): void => { setMenu(false); dispatch(action); };
  const select = (id: Subject | null): void => send({ type: "select", id });

  useEffect((): (() => void) => {
    function update(): void {
      setReduced(motion.matches);
      if (motion.matches) dispatch({ type: "pause" });
    }
    motion.addEventListener("change", update);
    return (): void => motion.removeEventListener("change", update);
  }, [motion]);
  useEffect((): void => {
    if (selected !== null) close.current?.focus({ preventScroll: true });
  }, [selected]);
  useEffect((): (() => void) => {
    function outside(event: PointerEvent): void {
      if (event.target instanceof Node && !picker.current?.parentElement?.contains(event.target)) setMenu(false);
    }
    function key(event: KeyboardEvent): void {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape" && (menu || selected !== null)) {
        setMenu(false);
        if (!menu) dispatch({ type: "select", id: null });
        picker.current?.focus();
      } else if (event.key === "Home" && !(event.target instanceof HTMLInputElement)) {
        event.preventDefault();
        setMenu(false);
        dispatch({ type: "reset", reduced });
      }
    }
    if (menu) document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key);
    return (): void => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key);
    };
  }, [menu, reduced, selected]);

  return <section className={styles.stage} aria-label="光伏巡检">
    <Canvas frameloop="demand" camera={{ fov: 50, near: .08, far: 300, position: [4, 8, 10] }}
      events={createCanvasEvents} dpr={[1, 1.5]} gl={DEFAULT_CANVAS_GL}
      onCreated={({ gl }): void => { gl.domElement.setAttribute("aria-label", "光伏场站，拖动旋转，滚轮缩放，点击无人机或组件查看详情"); }}
      fallback={<div role="alert">无法启动 WebGL。<button onClick={onReset}>重试</button></div>}>
      <PatrolScene register={register} elements={elements} state={state} reduced={reduced} dispatch={dispatch} />
    </Canvas>
    <div className={styles.shade} />
    <div className={styles.pins} ref={markers} hidden={view !== "overview"}>
      {anomalies.map((p: Panel) => <button key={p.id} data-pin={p.index} aria-label={`查看 ${p.id} 热斑`}
        title={p.id} onClick={(): void => select(p.index)} />)}
    </div>
    <svg className={styles.line} aria-hidden="true"><line ref={leader} /></svg>
    <div ref={popup} className={styles.popup} role="dialog" aria-label={panel ? `光伏组件 ${panel.id}` : "巡检无人机"}
      hidden={selected === null}>
      <button ref={close} className={styles.close} aria-label="关闭详情" onClick={(): void => select(null)}><Icon name="close" /></button>
      <h2>{panel ? `组件 ${panel.id}` : "巡检机 UAV-07"}</h2>
      <span ref={reading} />
      <canvas ref={image} width={192} height={88} hidden={!panel} aria-label="组件红外热像" />
      {panel ? <button className={styles.action} onClick={(): void => send({ type: "replay", index: panel.index })}>
        <Icon name="play" />回放扫描</button> :
        <button className={styles.action} onClick={(): void => send({ type: "view", view: "follow" })}>
          <Icon name="isolate" />跟随巡检</button>}
    </div>

    <header className={styles.header}>
      <div className={styles.heading}><h1>光伏巡检</h1><span>SOLAR PATROL</span></div>
      <div className={styles.picker}>
        <button ref={picker} title="选择巡检对象" aria-label="选择巡检对象" aria-expanded={menu}
          onClick={(): void => { setRow(panel?.row ?? row); setMenu(!menu); }}><Icon name="parts" /><span>选择对象</span></button>
        {menu && <div className={styles.grid} role="group" aria-label="巡检对象">
          <button aria-pressed={selected === "aircraft"} onClick={(): void => select("aircraft")}>巡检机 UAV-07</button>
          <div>{rows.map((name: string, i: number) => <button key={name} aria-label={name + " 排"} aria-pressed={i === row}
            onClick={(): void => setRow(i)}>{name}</button>)}</div>
          <div>{panels.filter((p: Panel): boolean => p.row === row).map((p: Panel) =>
            <button key={p.id} aria-pressed={p.index === selected} onClick={(): void => select(p.index)}>{p.id}</button>)}</div>
        </div>}
      </div>
      <div className={styles.views}>
        <button aria-pressed={view === "follow"} onClick={(): void => send({ type: "view", view: "follow" })}>
          <Icon name="isolate" />跟随机位</button>
        <button aria-pressed={view === "overview"} onClick={(): void => send({ type: "view", view: "overview" })}>
          <Icon name="expand" />场站俯瞰</button>
        <button aria-label="复位" title="复位" onClick={(): void => send({ type: "reset", reduced })}><Icon name="reset" /></button>
      </div>
    </header>
    <div className={styles.dock}>
      <div className={styles.options}>
        <button aria-pressed={beam} onClick={(): void => send({ type: "beam" })}>
          <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
            <ellipse cx="12" cy="18" rx="9" ry="3" /><path d="M3 18 12 3l9 15M8 11q4 2 8 0" />
          </svg>扫描光束</button>
        <button aria-pressed={thermal} onClick={(): void => send({ type: "thermal" })}>
          <Icon name="flow" />红外热像</button>
      </div>
      <div className={styles.player}>
        <button aria-label={running ? "暂停" : "播放"} title={running ? "暂停" : "播放"}
          onClick={(): void => send({ type: running ? "pause" : "play" })}><Icon name={running ? "pause" : "play"} /></button>
        <time ref={clock} />
        <div className={styles.timeline}>
          <input ref={progress} type="range" min={0} max={duration} step="0.01" defaultValue={6.55} aria-label="巡检进度"
            onInput={(e: FormEvent<HTMLInputElement>): void => send({ type: "scrub", time: e.currentTarget.valueAsNumber > duration - .01 ? duration : e.currentTarget.valueAsNumber })} />
          {anomalies.map((p: Panel) => <button key={p.id} style={{ left: `${100 * p.peakContact / duration}%` }}
            aria-label={`定位热斑 ${p.id}`} title={`热斑 ${p.id} · ${timestamp(p.peakContact)}`}
            onClick={(): void => send({ type: "jump", index: p.index })} />)}
        </div>
        <time>{timestamp(duration)}</time>
        <button title="切换倍速" aria-label={`播放速度 ${speed} 倍`} onClick={(): void => send({ type: "speed" })}>{speed}×</button>
        <button aria-label="从头巡检" title="从头巡检" onClick={(): void => send({ type: "restart" })}><Icon name="reset" /></button>
      </div>
    </div>
  </section>;
}

export default function SolarPatrolPage(): React.JSX.Element {
  return <ResettableScene scene={SolarPatrolExample} />;
}
