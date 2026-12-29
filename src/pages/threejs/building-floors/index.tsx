import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { Canvas } from "@react-three/fiber";
import { DEFAULT_CANVAS_DPR, DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { Icon } from "@/shared/components/Icon";
import { BuildingScene } from "./BuildingScene";
import { change, initialState, type Mode } from "./state";
import { floorPlan, towers } from "./plan";
import styles from "./index.module.scss";

const views: [Mode, string, "shell" | "expand" | "isolate"][] = [
  ["campus", "园区总览", "shell"], ["stack", "楼层拆分", "expand"], ["floor", "单层聚焦", "isolate"],
];

function BuildingFloorsExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const motion = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motion.matches);
  const [state, dispatch] = useReducer(change, reduced, initialState);
  const [menu, setMenu] = useState<"tower" | "level" | null>(null);
  const register = useSceneDisposal();
  const labels = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const leader = useRef<SVGLineElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const buildingButton = useRef<HTMLButtonElement>(null);
  const floorButton = useRef<HTMLButtonElement>(null);
  const elements = useMemo(() => ({ labels, popup, leader }), []);
  const { mode, level, room, day, orbit, running, spread } = state;
  const tower = towers[state.tower];
  const { rooms } = floorPlan(tower, level);
  const space = room === null ? undefined : rooms[room];
  const levels = Array.from({ length: tower.n }, (_: unknown, i: number): number => tower.n - i);

  useEffect((): (() => void) => {
    const media = (): void => {
      setReduced(motion.matches);
      if (motion.matches) dispatch({ type: "stop" });
    };
    motion.addEventListener("change", media);
    return (): void => motion.removeEventListener("change", media);
  }, [motion]);
  useEffect((): void => {
    if (state.popup) close.current?.focus({ preventScroll: true });
  }, [state.popup, level, room]);

  useEffect((): (() => void) => {
    function outside(event: PointerEvent): void {
      if (!(event.target instanceof Node)) return;
      const trigger = menu === "level" ? floorButton.current : buildingButton.current;
      if (!trigger?.parentElement?.contains(event.target)) setMenu(null);
    }
    function key(event: KeyboardEvent): void {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement) return;
      if (event.key === "Escape") {
        if (menu) {
          setMenu(null);
          (menu === "level" ? floorButton : buildingButton).current?.focus();
        } else {
          dispatch({ type: "escape" });
          (state.popup ? floorButton : buildingButton).current?.focus();
        }
      } else if (event.key === "Home") {
        event.preventDefault();
        setMenu(null);
        dispatch({ type: "reset", reduced });
      } else if (mode !== "campus" && (event.key === "PageUp" || event.key === "PageDown")) {
        event.preventDefault();
        setMenu(null);
        dispatch({ type: "level", level: level + (event.key === "PageUp" ? 1 : -1) });
      }
    }
    window.addEventListener("keydown", key);
    if (menu) document.addEventListener("pointerdown", outside);
    return (): void => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [menu, reduced, mode, level, state.popup]);

  function show(next: Mode): void {
    setMenu(null);
    dispatch({ type: "mode", mode: next });
  }

  return <section className={styles.stage} aria-label="楼宇分层">
    <Canvas frameloop="demand" camera={{ fov: 34, near: .25, far: 1200, position: [100, 130, 210] }}
      events={createCanvasEvents} dpr={DEFAULT_CANVAS_DPR} gl={DEFAULT_CANVAS_GL}
      onCreated={({ gl }): void => { gl.domElement.setAttribute("aria-label", "三维园区，拖动旋转，滚轮缩放，点击楼栋、楼层或房间查看详情"); }}
      fallback={<div role="alert">无法启动 WebGL。<button onClick={onReset}>重试</button></div>}>
      <BuildingScene register={register} elements={elements} state={state} reduced={reduced} dispatch={dispatch} />
    </Canvas>
    <div className={styles.shade} />
    <header className={styles.header}>
      <div className={styles.heading}><h1>楼宇分层</h1><span>LUMINA PARK</span></div>
      <div className={styles.picker}>
        <button ref={buildingButton} aria-label="选择楼栋" aria-expanded={menu === "tower"}
          onClick={(): void => setMenu(menu === "tower" ? null : "tower")}>
          <b>{tower.id}</b><span>{tower.name}</span><i>⌄</i>
        </button>
        {menu === "tower" && <div className={styles.buildings} role="group" aria-label="楼栋列表">
          {towers.map(({ id, name }, index: number) => <button key={id} aria-pressed={index === state.tower}
            onClick={(): void => { setMenu(null); dispatch({ type: "tower", index }); buildingButton.current?.focus(); }}>{id} 座 · {name}</button>)}
        </div>}
      </div>
      <div className={styles.tools}>
        <button title={day ? "切换夜景" : "切换日景"} aria-label={day ? "切换夜景" : "切换日景"}
          onClick={(): void => dispatch({ type: "toggle", key: "day" })}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={day ? "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z" :
            "M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"} /></svg>
        </button>
        <button aria-label="自动环绕" title="自动环绕" aria-pressed={orbit} onClick={(): void => dispatch({ type: "toggle", key: "orbit" })}><Icon name="orbit" /></button>
        <button aria-label="空间标注" title="空间标注" aria-pressed={state.labels} onClick={(): void => dispatch({ type: "toggle", key: "labels" })}><Icon name="labels" /></button>
        <button aria-label={running ? "暂停" : "继续"} title={running ? "暂停" : "继续"} onClick={(): void => dispatch({ type: "toggle", key: "running" })}><Icon name={running ? "pause" : "play"} /></button>
        <button aria-label="复位" title="复位" onClick={(): void => { setMenu(null); dispatch({ type: "reset", reduced }); }}><Icon name="reset" /></button>
      </div>
    </header>

    <div className={styles.markers} ref={labels} data-mode={mode} hidden={!state.labels}>
      {mode === "campus" && towers.map(({ id, name }, index: number) => <button key={id} data-index={index}
        onClick={(): void => dispatch({ type: "pick", index })}><b>{id}</b>{name}</button>)}
      {mode === "stack" && levels.filter((n: number): boolean => n === level || n === 1 || n === tower.n || n % 5 === 0)
        .map((n: number) => <button key={n} data-index={n - 1} aria-pressed={n === level}
          onClick={(): void => dispatch({ type: "level", level: n })}>{n}F</button>)}
      {mode === "floor" && rooms.map(({ name, id }, index: number) => <button key={id} data-index={index}
        onClick={(): void => dispatch({ type: "pick", index })}>{name}</button>)}
    </div>
    <svg className={styles.leader} aria-hidden="true"><line ref={leader} /></svg>
    <div ref={popup} className={styles.popup} hidden={!state.popup} role="dialog" aria-labelledby="building-space">
      <button ref={close} aria-label="关闭详情" onClick={(): void => { dispatch({ type: "dismiss" }); floorButton.current?.focus(); }}><Icon name="close" /></button>
      <small>{tower.id} 座 · {tower.name} {space && ` / ${level}F`}</small>
      <h2 id="building-space">{space ? space.name : `${level}F · ${rooms[0].name}`}</h2>
      {space ? <><p>房间编号　{space.id}</p><button aria-pressed={!state.lightsOff.has(space.id)} onClick={(): void => dispatch({ type: "light" })}>
        <Icon name="flow" />{state.lightsOff.has(space.id) ? "开启灯带" : "关闭灯带"}</button></> :
        <><p>{rooms.slice(1).map(({ name }): string => name).join(" · ")}</p>
          <button onClick={(): void => show("floor")}><Icon name="isolate" />进入楼层</button></>}
    </div>

    {mode !== "campus" && <aside className={styles.levels} aria-label="楼层切换">
      <button aria-label="上一层" title="上一层" disabled={level === tower.n} onClick={(): void => dispatch({ type: "level", level: level + 1 })}>⌃</button>
      <button ref={floorButton} aria-label="选择楼层" aria-expanded={menu === "level"} onClick={(): void => setMenu(menu === "level" ? null : "level")}>{level}F</button>
      <button aria-label="下一层" title="下一层" disabled={level === 1} onClick={(): void => dispatch({ type: "level", level: level - 1 })}>⌄</button>
      {menu === "level" && <div role="group" aria-label="楼层列表" className={styles.numbers}>
        {levels.map((n: number) => <button key={n} aria-pressed={level === n}
          onClick={(): void => { setMenu(null); dispatch({ type: "level", level: n }); floorButton.current?.focus(); }}>{n}F</button>)}
      </div>}
    </aside>}
    <nav className={styles.dock} aria-label="楼宇视角">
      {views.map(([id, name, icon]) => <button key={id} aria-pressed={mode === id} onClick={(): void => show(id)}><Icon name={icon} />{name}</button>)}
      {mode === "stack" && <button onClick={(): void => dispatch({ type: "spread", amount: spread ? 0 : 1 })}>
        <Icon name={spread ? "collapse" : "expand"} />{spread ? "合拢" : "展开"}</button>}
    </nav>
  </section>;
}

export default function BuildingFloorsPage(): React.JSX.Element {
  return <ResettableScene scene={BuildingFloorsExample} />;
}
