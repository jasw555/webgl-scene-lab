import { useEffect, useMemo, useReducer, useRef, useState, type ChangeEvent } from "react";
import { Canvas } from "@react-three/fiber";
import { DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { useSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { Icon } from "@/shared/components/Icon";
import { WorkshopScene } from "./WorkshopScene";
import { arms, stations } from "./kinematics";
import { change, initialState, views, primary, showSteps } from "./state";
import styles from "./index.module.scss";

const titles: Record<string, string> = { F: "前门总成", V: "整车滑橇", B: "白车身", L: "底盘举升台", S: "驾驶座舱", C: "动力底盘" };
function nameOf(id: string): string {
  const robot = arms.find((arm): boolean => arm.id === id);
  return robot ? stations[robot.kind] + "机械臂" : titles[id[0]];
}

const steps: [string, number][] = [["抓取", 2.6], ["搬运", 6], ["放置", 12.9], ["释放", 14.7], ["移送", 20.5]];

function AssemblyHallExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const motion = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motion.matches);
  const [s, send] = useReducer(change, reduced, initialState);
  const register = useSceneDisposal();
  const popup = useRef<HTMLDivElement>(null), leader = useRef<SVGLineElement>(null);
  const reading = useRef<HTMLSpanElement>(null), phase = useRef<HTMLSpanElement>(null);
  const pin = useRef<HTMLButtonElement>(null), slider = useRef<HTMLInputElement>(null), clock = useRef<HTMLOutputElement>(null);
  const station = useRef({ index: 0 });
  const elements = useMemo(() => ({ popup, leader, reading, phase, pin, slider, clock, station }), []);
  const id = primary[s.view];
  const active = s.selected ?? id;
  const current = arms.findIndex((arm): boolean => arm.id === active);
  const toggle = (key: "tour" | "labels" | "running"): void => send({ type: "toggle", key });
  const pick = (target: string): void => send({ type: "pick", id: target });
  const cycle = (step: number): void => pick(arms[((current < 0 && step < 0 ? 0 : current) + step + arms.length) % arms.length].id);
  const seek = (value: number): void => send({ type: "seek", value });

  useEffect((): (() => void) => {
    function update(): void {
      setReduced(motion.matches);
      if (motion.matches) send({ type: "reduce" });
    }
    function key(event: KeyboardEvent): void {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape") send({ type: "escape" });
      if (event.target instanceof HTMLInputElement) return;
      if (/^[1-7]$/.test(event.key)) send({ type: "view", index: Number(event.key) - 1 });
      if (event.key === "Home") {
        event.preventDefault();
        send({ type: "reset", reduced: motion.matches });
      }
      if (event.key === " " && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        if (!event.repeat) send({ type: "toggle", key: "running" });
      }
    }
    motion.addEventListener("change", update);
    window.addEventListener("keydown", key);
    return (): void => {
      motion.removeEventListener("change", update);
      window.removeEventListener("keydown", key);
    };
  }, [motion]);

  return <section className={styles.stage} aria-label="机械臂工位">
    <Canvas frameloop="demand" camera={{ near: .032, far: 110, fov: 36, position: [15, 3, 6] }}
      gl={DEFAULT_CANVAS_GL} dpr={[1, 1.45]} events={createCanvasEvents}
      onCreated={({ gl }): void => { gl.domElement.setAttribute("aria-label", "机械臂工位，点击设备聚焦，拖动旋转，滚轮缩放"); }}
      fallback={<div role="alert">无法启动 WebGL。<button onClick={onReset}>重试</button></div>}>
      <WorkshopScene register={register} state={s} reduced={reduced} dispatch={send} elements={elements} />
    </Canvas>
    <div className={styles.shade} />
    <button className={styles.pin} ref={pin} hidden={!id} aria-label={"定位机械臂 " + id} onClick={(): void => pick(id)}>{id} · {nameOf(id)}</button>
    <svg className={styles.line} aria-hidden="true"><line ref={leader} /></svg>
    <div className={styles.popup} ref={popup} role="dialog" hidden={!s.selected} aria-label={active + " " + nameOf(active)}>
      <button className={styles.close} aria-label="关闭详情" onClick={(): void => send({ type: "escape" })}><Icon name="close" /></button>
      <h2><b>{active}</b> {nameOf(active)}</h2>
      <span ref={reading} />
      <button className={styles.action} onClick={(): void => send({ type: "view", index: station.current.index })}>查看工位<Icon name="isolate" /></button>
    </div>
    <header className={styles.header}>
      <div className={styles.heading}><h1>机械臂工位</h1><span>ASSEMBLY HALL</span></div>
      <div className={styles.selection} hidden={!active}>
        <button aria-label="上一台机械臂" onClick={(): void => cycle(-1)}><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg></button>
        <button className={styles.object} onClick={(): void => pick(active)} aria-label={"聚焦 " + active}>{active} · {nameOf(active)}</button>
        <button aria-label="下一台机械臂" onClick={(): void => cycle(1)}><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg></button>
      </div>
      <div className={styles.tools}>
        <button title="巡航" aria-label="巡航" aria-pressed={s.tour} onClick={(): void => toggle("tour")}><Icon name="orbit" />巡航</button>
        <button title="空间标注" aria-label="空间标注" aria-pressed={s.labels} onClick={(): void => toggle("labels")}><Icon name="labels" /></button>
        <button title="复位" aria-label="复位" onClick={(): void => send({ type: "reset", reduced: motion.matches })}><Icon name="reset" /></button>
      </div>
    </header>
    <div className={styles.dock}>
      {showSteps(s) && <div className={styles.steps}>
        {steps.map(([name, at]: [string, number]): React.JSX.Element =>
          <button key={name} onClick={(): void => seek(at)}>{name}</button>)}
      </div>}
      <div className={styles.timeline}>
        <button className={styles.play} title={s.running ? "暂停" : "播放"} aria-label={s.running ? "暂停" : "播放"}
          onClick={(): void => toggle("running")}><Icon name={s.running ? "pause" : "play"} /></button>
        <span ref={phase} />
        <input ref={slider} type="range" aria-label="生产节拍" min="0" max="24" step="0.1" defaultValue="7.2"
          onChange={(event: ChangeEvent<HTMLInputElement>): void => seek(event.currentTarget.valueAsNumber)} />
        <output ref={clock} aria-live="off" /> <small>/ 24 s</small>
        <button title="播放速度" aria-label="播放速度" onClick={(): void => send({ type: "speed" })}>{s.speed}×</button>
      </div>
      <nav aria-label="工位视角" className={styles.views}>
        {views.map((name: string, i: number): React.JSX.Element => <button key={name} aria-pressed={s.view === i}
          onClick={(): void => send({ type: "view", index: i })}><b aria-hidden="true">0{i + 1}</b>{name}</button>)}
      </nav>
    </div>
  </section>;
}

export default function AssemblyHallPage(): React.JSX.Element {
  return <ResettableScene scene={AssemblyHallExample} />;
}
