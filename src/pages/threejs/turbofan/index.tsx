import { useEffect, useMemo, useReducer, useRef, useState, type ChangeEvent } from "react";
import { Canvas } from "@react-three/fiber";
import { DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { useSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { Icon } from "@/shared/components/Icon";
import { EngineScene } from "./EngineScene";
import { change, initialState, shots, layouts, banks, parts } from "./state";
import { cycle } from "./cycle";
import styles from "./index.module.scss";

function TurbofanExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const motion = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motion.matches);
  const [s, send] = useReducer(change, reduced, initialState);
  const register = useSceneDisposal();
  const stage = useRef<HTMLElement>(null);
  const [full, setFull] = useState(false);
  const [canExpand, setCanExpand] = useState(document.fullscreenEnabled);
  const popup = useRef<HTMLDivElement>(null), leader = useRef<SVGLineElement>(null);
  const labels = useRef<HTMLDivElement>(null), probe = useRef<HTMLOutputElement>(null);
  const dock = useRef<HTMLDivElement>(null), header = useRef<HTMLElement>(null);
  const elements = useMemo(() => ({ popup, leader, labels, probe, dock, header }), []);
  const active = s.selected ?? 0, part = parts[active];
  const metrics = useMemo(() => cycle(s.throttle), [s.throttle]);
  const id = s.probe ?? 3;
  const reset = (): void => send({ type: "reset", reduced: motion.matches });
  const pick = (index: number): void => send({ type: "pick", id: (index + parts.length) % parts.length });
  const sample = (value: number | null): void => send({ type: "probe", value });
  const view = (id: number): void => send({ type: "view", id });
  const move = (key: "spread" | "throttle"): ((e: ChangeEvent<HTMLInputElement>) => void) => (event: ChangeEvent<HTMLInputElement>): void =>
    send({ type: key, value: event.currentTarget.valueAsNumber });

  async function toggleScreen(): Promise<void> {
    try {
      if (document.fullscreenElement === stage.current) await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch {
      // 嵌入容器可能限制全屏权限，保留原有画布和全部场景操作。
      setCanExpand(false);
    }
  }

  useEffect((): (() => void) => {
    function screen(): void { setFull(document.fullscreenElement === stage.current); }
    document.addEventListener("fullscreenchange", screen);
    function media(): void {
      setReduced(motion.matches);
      if (motion.matches) send({ type: "reduce" });
    }
    function key(e: KeyboardEvent): void {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.key === "Escape") send({ type: "escape" });
      if (e.target instanceof HTMLInputElement && e.key !== " ") return;
      if (/^[1-5]$/.test(e.key)) send({ type: "view", id: shots[Number(e.key) - 1].id });
      if (e.key.toLowerCase() === "r") send({ type: "reset", reduced: motion.matches });
      if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        send({ type: "pause" });
      }
    }
    motion.addEventListener("change", media);
    window.addEventListener("keydown", key);
    return (): void => {
      document.removeEventListener("fullscreenchange", screen);
      motion.removeEventListener("change", media);
      window.removeEventListener("keydown", key);
    };
  }, [motion]);

  return <section ref={stage} className={styles.stage} aria-label="涡扇发动机">
    <Canvas frameloop="demand" camera={{ near: .05, far: 95, fov: 31.5, position: [11, 3, 9] }}
      gl={DEFAULT_CANVAS_GL} dpr={[1, 1.5]} events={createCanvasEvents}
      onDoubleClick={reset}
      onCreated={({ gl }): void => gl.domElement.setAttribute("aria-label", "涡扇发动机，点选部件聚焦，拖动旋转，滚轮缩放，双击复位")}
      fallback={<div role="alert">无法启动 WebGL。<button onClick={onReset}>重试</button></div>}>
      <EngineScene register={register} state={s} reduced={reduced} dispatch={send} elements={elements} />
    </Canvas>
    <header className={styles.header} ref={header}>
      <div className={styles.heading}><h1>涡扇发动机</h1><span>AERO / ENGINE LAB</span></div>
      <nav aria-label="发动机视角">
        {shots.map((shot, i: number): React.JSX.Element =>
          <button key={shot.id} aria-pressed={(s.view === 1 ? 2 : s.view === 4 ? 3 : s.view) === shot.id} title={shot.title + " · " + shot.short + " · " + (i + 1)}
            onClick={(): void => view(shot.id)}>{shot.title}</button>)}
      </nav>
      <div className={styles.tools}>
        <button title="巡航" aria-label="巡航" aria-pressed={s.tour} onClick={(): void => send({ type: "tour" })}><Icon name="orbit" />巡航</button>
        <button title={s.running ? "暂停" : "播放"} aria-label={s.running ? "暂停" : "播放"} onClick={(): void => send({ type: "pause" })}><Icon name={s.running ? "pause" : "play"} /></button>
        <button title="复位 · R" aria-label="复位" onClick={reset}><Icon name="reset" /></button>
        {canExpand && <button title={full ? "退出全屏" : "全屏"} aria-label={full ? "退出全屏" : "全屏"}
          onClick={toggleScreen}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={full ? "M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6" : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"} />
          </svg></button>}
      </div>
    </header>

    <div ref={labels} className={styles.labels}>
      {[0, 2, 3, 5].map((n: number): React.JSX.Element =>
        <button key={n} value={n} onClick={(): void => pick(n)} aria-label={"定位" + parts[n].name}>{parts[n].name}</button>)}
    </div>
    <svg className={styles.line} aria-hidden="true"><line ref={leader} /></svg>
    <div className={styles.popup} ref={popup} hidden={s.selected === null} role="dialog" aria-label={part.name}>
      <button className={styles.close} aria-label="关闭详情" onClick={(): void => send({ type: "escape" })}><Icon name="close" /></button>
      <h2>{part.name}<small>{part.short}</small></h2>
      <p>{part.note}</p>
      <div className={styles.actions}>
        <button aria-label="上一个部件" onClick={(): void => pick(active - 1)}>‹</button>
        <button onClick={(): void => send({ type: "only" })}><Icon name="isolate" />{s.only ? "显示全部" : "单独查看"}</button>
        <button aria-label="下一个部件" onClick={(): void => pick(active + 1)}>›</button>
      </div>
    </div>
    <output className={styles.probe} ref={probe} hidden={s.probe === null}>{banks[id]} <b>{Math.round(metrics.temps[id])} °C</b></output>

    <div className={styles.dock} ref={dock}>
      {s.probe !== null && <div className={styles.sample}>
        <input type="range" min={0} max={5} name="probe" aria-label="温度取样位置" aria-valuetext={banks[id]} value={id}
          onChange={(e: ChangeEvent<HTMLInputElement>): void => sample(e.currentTarget.valueAsNumber)} />
        <div>{banks.map((name: string, n: number): React.JSX.Element =>
          <button key={name} aria-pressed={n === id} onClick={(): void => sample(n)}>{name}</button>)}</div>
      </div>}
      <div className={styles.controls}>
        <div className={styles.modes}>
          {layouts.map((name: string, i: number): React.JSX.Element =>
            <button key={name} aria-pressed={s.layout === i} onClick={(): void => send({ type: "layout", value: i })}>{name}</button>)}
        </div>
        <div className={styles.sliders}>
          <label>油门<input aria-label="油门" name="throttle" type="range" value={s.throttle} onChange={move("throttle")} /><b>{s.throttle}%</b></label>
          <label>轴向间距<input aria-label="轴向间距" name="spread" type="range" value={s.layout === 2 ? s.spread : 0} onChange={move("spread")} /><b>{s.layout === 2 ? s.spread : 0}%</b></label>
        </div>
        <div className={styles.flags}>
          <button aria-pressed={s.air && !s.only} disabled={s.only} onClick={(): void => send({ type: "air" })}>
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
              <path d="M2 6q5-4 10 0t10 0M2 12q5-4 10 0t10 0M2 18q5-4 10 0t10 0" />
            </svg>气流</button>
          <button aria-pressed={s.labels && s.view === -1 && s.probe === null} onClick={(): void => send({ type: "labels" })}><Icon name="labels" />标注</button>
          <button aria-pressed={s.probe !== null} title="沿气流取样" onClick={(): void => sample(s.probe === null ? 3 : null)}><Icon name="flow" />取样</button>
        </div>
      </div>
    </div>
  </section>;
}

export default function TurbofanPage(): React.JSX.Element {
  return <ResettableScene scene={TurbofanExample} />;
}
