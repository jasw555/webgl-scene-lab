import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { DEFAULT_CANVAS_DPR, DEFAULT_CANVAS_GL } from "@/shared/threejs/canvas";
import { createCanvasEvents } from "@/shared/threejs/createCanvasEvents";
import { configureRenderer } from "@/shared/threejs/renderer";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { WarehouseScene } from "./WarehouseScene";
import { Icon } from "./Icon";
import { initialState, type Handlers, type Mode, type ViewerState } from "./state";
import { captions, isDocked, type Phase } from "./transport";
import { markers, sites, siteIds, type SiteId } from "./sites";
import styles from "./index.module.scss";

const views = [["overview", "全景"], ["top", "俯视"], ["follow", "跟拍"]] as const;

function WarehouseAgvExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const media = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(media.matches);
  const [state, setState] = useState((): ViewerState => initialState(reduced));
  const [phase, setPhase] = useState<Phase>("pickup");
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [list, setList] = useState(false);
  const labels = useRef<HTMLDivElement>(null);
  const line = useRef<SVGLineElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const devices = useRef<HTMLButtonElement>(null);
  const refs = useMemo(() => ({ card, line, labels }), []);
  const { selected, mode, running, day, automatic, speed } = state;
  const device = selected && sites[selected];
  const waiting = isDocked(phase);
  const action = phase === "pickup" || phase === "returning" || phase === "loading" ? "装货" : "卸货";
  const following = mode === "follow";
  const handlers = useMemo((): Handlers => ({
    select(id: SiteId | null): void {
      setList(false);
      setState((old: ViewerState): ViewerState => ({
        ...old, selected: id, mode: id ? "focus" : old.selected ? "manual" : old.mode,
      }));
    },
    manual(): void { setState((old: ViewerState): ViewerState => old.mode === "manual" ? old : { ...old, mode: "manual" }); },
    phase: setPhase,
    ready(): void { setStatus("ready"); },
    fail(): void { setStatus("failed"); },
  }), []);

  const dismiss = useCallback((): void => {
    handlers.select(null);
    devices.current?.focus({ preventScroll: true });
  }, [handlers]);

  useEffect((): void => {
    if (selected) close.current?.focus({ preventScroll: true });
  }, [selected]);

  useEffect((): (() => void) => {
    const update = (): void => {
      setReduced(media.matches);
      if (media.matches) setState((old: ViewerState): ViewerState => ({ ...old, running: false }));
    };
    media.addEventListener("change", update);
    return (): void => media.removeEventListener("change", update);
  }, [media]);

  useEffect((): (() => void) => {
    function key(event: KeyboardEvent): void {
      if (event.key !== "Escape") return;
      if (list) { setList(false); devices.current?.focus(); }
      else if (selected) dismiss();
      else if (mode === "follow") handlers.manual();
    }
    window.addEventListener("keydown", key);
    return (): void => window.removeEventListener("keydown", key);
  }, [handlers, mode, list, selected, dismiss]);

  function view(next: Mode): void {
    setList(false);
    setState({ ...state, mode: next === "follow" && following ? "manual" : next, selected: null });
  }
  function reset(): void {
    setList(false);
    setState(initialState(reduced, state.revision + 1));
  }
  function transfer(): void {
    if (waiting) setState({ ...state, running: true, command: state.command + 1 });
  }

  return <section className={styles.stage} data-day={day} aria-label="仓储小车">
    <Canvas frameloop="demand" camera={{ position: [24, 34, 32], fov: 36, near: 0.1, far: 210 }}
      events={createCanvasEvents} dpr={DEFAULT_CANVAS_DPR} gl={{ ...DEFAULT_CANVAS_GL, alpha: true }} shadows="percentage"
      onCreated={({ gl }): void => {
        configureRenderer(gl);
        gl.domElement.setAttribute("aria-label", "仓库三维场景，拖动旋转，滚轮缩放，点击设备查看详情");
      }}>
      <WarehouseScene state={state} reduced={reduced} handlers={handlers} refs={refs} />
    </Canvas>
    {status !== "ready" && <div className={styles.loading} role="status">
      {status === "loading" ? "正在载入仓库…" : <>仓储模型加载失败<button onClick={onReset}>重试</button></>}
    </div>}
    <header className={styles.header}>
      <div className={styles.heading}>
        <h1>仓储小车</h1><span>WAREHOUSE AGV</span>
        <p data-active={running && (automatic || !waiting)}>{running ? captions[phase] : "已暂停"}</p>
      </div>
      <div className={styles.picker}>
        <button ref={devices} title="设备列表" aria-label="设备列表" aria-expanded={list} onClick={(): void => setList(!list)}>
          <Icon name="list" /><span>选择设备</span>
        </button>
        {list && <div className={styles.devices} role="group" aria-label="选择设备">
          {siteIds.map((id: SiteId): React.JSX.Element => <button key={id} aria-pressed={selected === id}
            onClick={(): void => handlers.select(id)}>{sites[id].name}</button>)}
        </div>}
      </div>
      <div className={styles.views} role="group" aria-label="视角与显示">
        {views.map(([key, title]): React.JSX.Element => <button key={key} className={styles.camera} aria-pressed={mode === key} aria-label={title}
          title={following && key === "follow" ? "退出跟拍" : title} onClick={(): void => view(key)}>
          <Icon name={key} /><span>{following && key === "follow" ? "退出跟拍" : title}</span>
        </button>)}
        <i />
        <button title="标注" aria-label="标注" aria-pressed={state.labels} onClick={(): void => setState({ ...state, labels: !state.labels })}><Icon name="labels" /></button>
        <button title={day ? "切换夜景" : "切换日景"} aria-label={day ? "切换夜景" : "切换日景"}
          onClick={(): void => setState({ ...state, day: !day })}><Icon name={day ? "night" : "day"} /></button>
      </div>
    </header>
    <div ref={labels} className={styles.pins} hidden={!!selected || !state.labels || list || following || status !== "ready"}>
      {markers.map((id: SiteId): React.JSX.Element => <div key={id} data-site={id}>
        <button onClick={(): void => handlers.select(id)}>{sites[id].name}</button>
      </div>)}
    </div>
    <svg className={styles.line} aria-hidden="true"><line ref={line} /></svg>
    <div ref={card} className={styles.card} role="dialog" aria-labelledby="warehouse-title" hidden={!device}>
      <button ref={close} aria-label="关闭详情" className={styles.close} onClick={dismiss}><Icon name="close" /></button>
      <h2 id="warehouse-title">{device?.name}</h2>
      <p>{device?.description}</p>
      {selected === "agv" ? <button onClick={(): void => view("follow")}><Icon name="follow" />跟随小车</button>
        : <button onClick={(): void => view("overview")}><Icon name="overview" />返回全景</button>}
    </div>
    <div className={styles.dock} role="group" aria-label="搬运控制">
      <button className={styles.primary} onClick={(): void => setState({ ...state, running: !running })}>
        <Icon name={running ? "pause" : "play"} />{running ? "暂停" : "继续"}
      </button>
      <button title="巡游速度" aria-label="巡游速度" onClick={(): void => setState({ ...state, speed: speed === 4 ? 1 : speed * 2 })}>{speed}×</button>
      <i />
      <button role="switch" aria-checked={automatic} aria-label="自动装卸" title="关闭后到站等待手动装卸"
        onClick={(): void => setState({ ...state, automatic: !automatic })}><b />自动装卸</button>
      {!automatic && <button className={styles.transfer} disabled={!waiting} onClick={transfer}><Icon name="cargo" />{action}</button>}
      <i />
      <button title="复位" aria-label="复位" onClick={reset}><Icon name="reset" /><span>复位</span></button>
    </div>
  </section>;
}

export default function WarehouseAgvPage(): React.JSX.Element {
  return <ResettableScene scene={WarehouseAgvExample} />;
}
