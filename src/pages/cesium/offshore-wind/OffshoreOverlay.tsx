import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Matrix4, type Viewer } from "cesium";
import { unitName, type FarmView } from "@/shared/utils/offshoreLink";
import { positionLeader } from "@/shared/utils/leader";
import { Icon } from "@/shared/components/Icon";
import { project } from "./controls";
import { station, units } from "./layout";
import type { FarmSession } from "./state";
import styles from "./scene.module.scss";

export interface OffshoreOverlayProps { viewer: Viewer; session: FarmSession }

const views: [FarmView, string, string][] = [
  ["near", "风场近景", "M12 11 9 3q3-2 3 8m1 1 8 4q-2 3-8-4m-2 0-8 4q-1-4 8-4m1 1v8M7 21h10"],
  ["field", "阵列全景", "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M7 12h10m-5-4v8"],
  ["orbit", "机舱环视", "M12 10a2 2 0 1 1 0 4 2 2 0 1 1 0-4M3 12a9 5 0 1 1 4 4M2 17l1-5 4 2"],
  ["grid", "海底集电", "M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10M3 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0"],
  ["station", "升压站", "M4 20h16M6 20V6l12-3v17M10 9h4m-4 4h4m-4 4h4"],
];
const sites = [station, ...units];
const name = (id: number): string => id ? unitName(id) : "海上升压站";

export function OffshoreOverlay({ viewer, session }: OffshoreOverlayProps): React.JSX.Element {
  const state = useSyncExternalStore(session.subscribe, session.read);
  const { selected, unit, view, night, running, labels, flow } = state;
  const [open, setOpen] = useState(false);
  const markers = useRef<HTMLDivElement>(null);
  const leader = useRef<SVGLineElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const viewBar = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();

  useLayoutEffect((): (() => void) | undefined => {
    const line = leader.current;
    if (!line || viewer.isDestroyed()) return;
    line.style.visibility = "hidden";
    if (selected === null && !labels) return;
    const lastView = new Matrix4();
    let width = 0;
    let height = 0;
    const nodes = Array.from(markers.current?.querySelectorAll("button") ?? []);
    const place = (): void => {
      if (viewer.isDestroyed()) return;
      const w = viewer.canvas.clientWidth;
      const h = viewer.canvas.clientHeight;
      if (width === w && height === h && Matrix4.equals(lastView, viewer.camera.viewMatrix)) return;
      width = w;
      height = h;
      Matrix4.clone(viewer.camera.viewMatrix, lastView);
      const mobile = w < 640;
      const seen: { x: number; y: number }[] = [];
      nodes.forEach((node: HTMLButtonElement, id: number): void => {
        const p = project(viewer, id);
        const visible = p && p.x > 34 && p.x < w - 34 && p.y > 106 && p.y < h - 49 &&
          !seen.some(({ x, y }): boolean => Math.abs(x - p.x) < 76 && Math.abs(y - p.y) < 32);
        node.hidden = !visible;
        if (!visible) return;
        seen.push(p);
        node.style.transform = `translate3d(${Math.round(p.x)}px,${Math.round(p.y)}px,0) translate(-50%, -180%)`;
      });
      const popup = card.current;
      if (selected === null || !popup) return;
      const p = project(viewer, selected);
      const visible = p && p.x >= 0 && p.y >= 0 && p.x <= w && p.y <= h;
      popup.style.visibility = visible ? "visible" : "hidden";
      if (!visible) { line.style.visibility = "hidden"; return; }
      const cw = popup.offsetWidth;
      const ch = popup.offsetHeight;
      const offset = Math.min(w * .21, 215);
      const left = p.x + offset + cw < w - 12 ? p.x + offset : p.x - offset - cw;
      // 弹窗相对工具栏安全边界平移，引线仍使用画布坐标。
      const inset = popup.offsetLeft;
      const x = Math.min(w - cw - 12, Math.max(12, inset, mobile ? (w - cw) / 2 : left));
      // 竖屏海缆集中在画面中下方，卡片上移给整段高亮让位。
      const y = mobile && view === "grid" ? 59 :
        Math.max(58, Math.min((viewBar.current?.offsetTop ?? h) - ch - 8, mobile ? p.y + 50 : p.y - ch * .47));
      positionLeader(line, !mobile, p.x, p.y, x > p.x ? x : x + cw, y + ch * .47);
      popup.style.transform = `translate3d(${Math.round(x - inset)}px,${Math.round(y)}px,0)`;
    };
    place();
    return viewer.scene.postRender.addEventListener(place);
  }, [viewer, selected, labels, view]);

  useEffect((): void => {
    if (selected !== null) close.current?.focus({ preventScroll: true });
  }, [selected]);

  useEffect((): (() => void) => {
    const outside = (event: PointerEvent): void => {
      if (open && event.target instanceof Node && !trigger.current?.parentElement?.contains(event.target)) setOpen(false);
    };
    const key = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || (!open && selected === null)) return;
      if (open) setOpen(false);
      else session.select(null);
      trigger.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", key);
    if (open) document.addEventListener("pointerdown", outside);
    return (): void => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key);
    };
  }, [session, selected, open]);

  function choose(id: number): void {
    setOpen(false);
    session.select(id);
  }

  function changeView(next: FarmView): void {
    setOpen(false);
    session.focus(next);
  }

  return <div className={styles.ui}>
    <header>
      <div className={styles.title}><h1>海上风场</h1><small>OFFSHORE WIND</small></div>
      <div className={styles.picker}>
        <button ref={trigger} aria-label={`选择机组，当前 ${name(unit)}`} aria-expanded={open}
          onClick={(): void => setOpen(!open)}>{name(unit)} <span aria-hidden="true">⌄</span></button>
        {open && <div className={styles.list} role="group" aria-label="机组选择">
          {units.map(({ id }) => <button key={id} aria-label={name(id)} aria-pressed={unit === id}
            onClick={(): void => choose(id)}>{String(id).padStart(2, "0")}</button>)}
        </div>}
      </div>
      <div className={styles.tools}>
        <button aria-pressed={night} aria-label="夜景" title="夜景" onClick={(): void => session.toggle("night")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/></svg><span>夜景</span>
        </button>
        <button aria-label="风场流线" title="风场流线" aria-pressed={flow} disabled={view === "grid"} onClick={(): void => session.toggle("flow")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h9a3 3 0 1 0-3-3M2 12h16a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3"/></svg>
        </button>
        <button aria-label="机组标注" title="机组标注" aria-pressed={labels} onClick={(): void => session.toggle("labels")}><Icon name="labels" /></button>
        <button aria-label={running ? "暂停" : "继续"} title={running ? "暂停" : "继续"} onClick={(): void => session.toggle("running")}><Icon name={running ? "pause" : "play"} /></button>
        <button aria-label="复位" title="复位" onClick={(): void => { setOpen(false); session.reset(); }}><Icon name="reset" /></button>
      </div>
    </header>
    <div className={styles.markers} ref={markers}>
      {labels && sites.map(({ id }) => <button key={id} aria-pressed={unit === id} onClick={(): void => choose(id)}>{name(id)}</button>)}
    </div>
    <svg className={styles.leader} aria-hidden="true"><line ref={leader} /></svg>
    {selected !== null && <div ref={card} className={styles.card} role="dialog" aria-labelledby="offshore-name">
      <button ref={close} className={styles.close} aria-label="关闭详情" onClick={(): void => { session.select(null); trigger.current?.focus(); }}><Icon name="close" /></button>
      <h2 id="offshore-name">{name(selected)}</h2>
      <p>{selected ? `第 ${Math.ceil(selected / 5)} 排 · ${(selected - 1) % 5 + 1} 号集电回路 → 升压站` : "汇集 5 条集电回路，经海缆送出"}</p>
      <div className={styles.links}>
        {selected > 0 && <Link to={{ pathname: "/three/wind-turbine", search: session.search() }}
          onPointerDown={(event: React.PointerEvent<HTMLAnchorElement>): void => {
            event.currentTarget.href = "#/three/wind-turbine" + session.search();
          }}
          onClick={(event: React.MouseEvent<HTMLAnchorElement>): void => {
            const search = session.search();
            event.currentTarget.href = "#/three/wind-turbine" + search;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            // 快照以点击瞬间的镜头为准，同时更新来源地址，兼容浏览器后退。
            window.history.replaceState(window.history.state, "", "#/cesium/offshore-wind" + search);
            void navigate("/three/wind-turbine" + search, { state: { fromFarm: true } });
          }}>查看机舱 <span aria-hidden="true">↗</span></Link>}
        {view === "grid" ? <button onClick={(): void => session.focus(selected ? "near" : "station")}>{selected ? "聚焦风机" : "聚焦升压站"}</button> :
          <button onClick={(): void => changeView("grid")}>查看海缆</button>}
      </div>
    </div>}
    <nav ref={viewBar} className={styles.views} aria-label="风场视角">
      {views.map(([id, label, path]) => <button key={id} aria-pressed={view === id} onClick={(): void => changeView(id)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg>{label}
      </button>)}
    </nav>
  </div>;
}
