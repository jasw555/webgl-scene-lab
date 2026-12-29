import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createViewer, initialState, type Viewer } from "./viewer";
import type { SceneOptions, State, Target, Timeline } from "./types";

type Panel = "objects" | "settings" | null;

export interface SceneControls {
  host: RefObject<HTMLDivElement | null>;
  header: RefObject<HTMLElement | null>;
  footer: RefObject<HTMLElement | null>;
  card: RefObject<HTMLDivElement | null>;
  marker: RefObject<HTMLDivElement | null>;
  line: RefObject<SVGLineElement | null>;
  picker: RefObject<HTMLButtonElement | null>;
  slider: RefObject<HTMLInputElement | null>;
  label: RefObject<HTMLOutputElement | null>;
  panel: Panel;
  targets: Target[];
  target?: Target;
  view: number;
  paused: boolean;
  time: number;
  timeline?: Timeline;
  setPanel(panel: Panel): void;
  choose(id: number | null): void;
  setView(id: number): void;
  seek(time: number): void;
  toggle(): void;
  reset(): void;
}

export interface SceneSession<Values> extends SceneControls {
  values: Values;
  update: Viewer<Values>["update"];
}

// 每次挂载独享场景。参数变化只通知当前渲染器，不重建模型或逐帧更新 React。
export function useScene<Values extends Record<string, number>>(options: SceneOptions<Values>): SceneSession<Values> {
  const host = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null), line = useRef<SVGLineElement>(null);
  const header = useRef<HTMLElement>(null), footer = useRef<HTMLElement>(null);
  const picker = useRef<HTMLButtonElement>(null), slider = useRef<HTMLInputElement>(null);
  const label = useRef<HTMLOutputElement>(null), viewer = useRef<Viewer<Values> | null>(null);
  const [state, setState] = useState((): State<Values> => initialState(options, true));
  const [targets, setTargets] = useState<Target[]>([]);
  const [panel, setPanel] = useState<Panel>(null);

  useLayoutEffect((): (() => void) | undefined => {
    if (!host.current) return;
    const overlay = card.current && marker.current && line.current ? {
      card: card.current, marker: marker.current, line: line.current, top: header.current, bottom: footer.current,
    } : null;
    const instance = createViewer(host.current, options, overlay, setState, slider.current, label.current);
    viewer.current = instance;
    setTargets(instance.targets);
    return (): void => { instance.dispose(); viewer.current = null; };
  }, [options]);

  useLayoutEffect((): (() => void) => {
    function key(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        if (!panel) viewer.current?.choose(null);
        setPanel(null);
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
  }, [panel]);

  return {
    host, header, footer, card, marker, line, picker, slider, label, panel, setPanel,
    targets, target: state.selected === null ? undefined : targets[state.selected],
    values: state.values, view: state.view, paused: state.paused, time: state.t, timeline: options.timeline,
    choose(id: number | null): void { viewer.current?.choose(id); },
    setView(id: number): void { setPanel(null); viewer.current?.view(id); },
    toggle(): void { viewer.current?.toggle(); },
    reset(): void { setPanel(null); viewer.current?.reset(); },
    seek(time: number): void { viewer.current?.seek(time); },
    update(patch: Partial<Values>, nextView?: number, time?: number): void {
      viewer.current?.update(patch, nextView, time);
    },
  };
}
