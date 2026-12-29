import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { decodeOffshore, unitName, type OffshoreSnapshot } from "@/shared/utils/offshoreLink";
import { DEFAULT_CANVAS_DPR, DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { configureRenderer } from "@/shared/threejs/renderer";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { WindScene } from "./WindScene";
import { markers, parts, partIds, type PartId } from "./parts";
import { initialState, type ViewerState } from "./viewerState";
import { Icon } from "@/shared/components/Icon";
import styles from "./index.module.scss";

const switches = [
  ["shell", "外壳"], ["wire", "线框"], ["flow", "能量流"], ["orbit", "环绕"], ["labels", "标注"],
] as const;

function WindTurbineExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  const offshore = useMemo((): OffshoreSnapshot | null => decodeOffshore(location.search), [location.search]);
  const origin: unknown = location.state;
  const fromFarm = typeof origin === "object" && origin !== null && "fromFarm" in origin && origin.fromFarm === true;
  const motion = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motion.matches);
  const [state, setState] = useState((): ViewerState => initialState(reduced));
  const [list, setList] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const leader = useRef<SVGLineElement>(null);
  const elements = useMemo(() => ({ slider, labels, popup, leader }), []);
  const { selected, running, isolated } = state;
  const part = selected ? parts[selected] : null;
  const expanded = state.motion.animate ? state.motion.target === 1 : state.motion.target >= 0.5;
  const select = useCallback((id: PartId | null): void => {
    setState((old: ViewerState): ViewerState => ({
      ...old, selected: id, isolated: id !== null && old.isolated && old.selected === id,
      orbit: id ? false : old.orbit,
    }));
    setList(false);
  }, []);
  const dismiss = useCallback((): void => {
    select(null);
    trigger.current?.focus({ preventScroll: true });
  }, [select]);

  useEffect((): (() => void) => {
    const change = (): void => {
      setReduced(motion.matches);
      if (motion.matches) setState((old: ViewerState): ViewerState => ({ ...old, orbit: false, running: false }));
    };
    motion.addEventListener("change", change);
    return (): void => motion.removeEventListener("change", change);
  }, [motion]);
  useEffect((): void => {
    if (selected) close.current?.focus({ preventScroll: true });
  }, [selected]);
  useEffect((): (() => void) => {
    function onKey(event: KeyboardEvent): void {
      if (event.key !== "Escape") return;
      if (list) { setList(false); trigger.current?.focus(); }
      else if (selected) dismiss();
    }
    window.addEventListener("keydown", onKey);
    return (): void => window.removeEventListener("keydown", onKey);
  }, [selected, list, dismiss]);

  function reset(): void {
    setList(false);
    setState(initialState(reduced, state.revision + 1));
  }

  return <section className={styles.stage} aria-label="风机拆解">
    <Canvas frameloop="demand" camera={{ position: [-10, 6, 12], fov: 32, near: 0.1, far: 150 }}
      events={createCanvasEvents} dpr={DEFAULT_CANVAS_DPR} gl={{ ...DEFAULT_CANVAS_GL, alpha: true }}
      onCreated={({ gl }): void => {
        configureRenderer(gl);
        gl.toneMappingExposure = 1.23;
        gl.domElement.setAttribute("aria-label", "三维风机，拖动旋转，滚轮缩放，点选部件聚焦");
      }}
      fallback={<div role="alert">无法启动 WebGL。<button onClick={onReset}>重试</button></div>}>
      <WindScene elements={elements} state={state} reduced={reduced} select={select} />
    </Canvas>
    <header className={styles.header}>
      <div className={styles.heading} title="拖动旋转 · 滚轮缩放 · 点击部件查看详情">
        <h1>风机拆解</h1><span>WIND TURBINE</span>
      </div>
      <div className={styles.picker}>
        <button ref={trigger} aria-expanded={list} aria-label="部件列表" title="部件列表" onClick={(): void => setList(!list)}>
          <Icon name="parts" /><span>选择部件</span>
        </button>
        {list && <div className={styles.list} role="group" aria-label="选择部件">
          {partIds.map((id: PartId): React.JSX.Element => <button key={id} aria-pressed={id === selected}
            onClick={(): void => select(id)}>{parts[id].name}</button>)}
        </div>}
      </div>
      {offshore && <Link className={styles.back} replace to={{ pathname: "/cesium/offshore-wind", search: location.search }}
        onClick={(event: React.MouseEvent<HTMLAnchorElement>): void => {
          // 从风场进入时回到原历史记录。独立打开或另开标签时用地址中的快照恢复。
          if (!fromFarm || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
          event.preventDefault();
          void navigate(-1);
        }}>
        <span aria-hidden="true">←</span>返回风场 · {unitName(offshore.unit)}
      </Link>}
      <div className={styles.tools} role="group" aria-label="场景显示">
        {switches.map(([key, name]): React.JSX.Element =>
          <button key={key} title={name} aria-label={name} aria-pressed={state[key]}
            disabled={isolated && (key === "shell" || key === "flow")}
            onClick={(): void => setState({ ...state, [key]: !state[key] })}>
            <Icon name={key} /><span>{name}</span>
          </button>)}
      </div>
    </header>

    <div ref={labels} className={styles.labels} hidden={!state.labels || !!selected || list}>
      {markers.map((id: PartId): React.JSX.Element => <div key={id} data-part={id}>
        <button onClick={(): void => select(id)}>{parts[id].name}</button>
      </div>)}
    </div>
    <svg className={styles.leader} aria-hidden="true"><line ref={leader} /></svg>
    <div ref={popup} className={styles.popup} role="dialog" aria-labelledby="wind-part" hidden={!part}>
      <button ref={close} className={styles.close} aria-label="关闭详情" onClick={dismiss}><Icon name="close" /></button>
      <h2 id="wind-part">{part?.name}</h2>
      <p>{part?.detail}</p>
      <button className={styles.isolate} aria-pressed={isolated} onClick={(): void => setState({ ...state, isolated: !isolated })}>
        <Icon name={isolated ? "shell" : "isolate"} />{isolated ? "显示整机" : "单独查看"}
      </button>
    </div>

    <div className={styles.dock} role="group" aria-label="风机操作">
      <button aria-label={running ? "暂停" : "启动"} title={running ? "暂停" : "启动"}
        onClick={(): void => setState({ ...state, running: !running })}>
        <Icon name={running ? "pause" : "play"} /><span>{running ? "暂停" : "启动"}</span>
      </button>
      <div className={styles.divider} />
      <button className={styles.primary} onClick={(): void => setState({ ...state, motion: { target: expanded ? 0 : 1, animate: true } })}>
        <Icon name={expanded ? "collapse" : "expand"} />{expanded ? "合拢" : "拆解"}
      </button>
      <input ref={slider} name="explode" type="range" min={0} max={100} defaultValue={0} aria-label="拆解进度"
        onInput={(event): void => setState({ ...state, motion: { target: event.currentTarget.valueAsNumber / 100, animate: false } })} />
      <div className={styles.divider} />
      <button title="复位" aria-label="复位" onClick={reset}><Icon name="reset" /><span>复位</span></button>
    </div>
  </section>;
}

export default function WindTurbinePage(): React.JSX.Element {
  return <ResettableScene scene={WindTurbineExample} />;
}
