import { createContext, useEffect, useReducer, useRef, type RefObject } from "react";
import { changeDisplay, initialDisplay, type DisplayMode } from "./display";

export interface FullscreenControls {
  mode: DisplayMode;
  toggleFullscreen: () => void;
}

export const FullscreenContext = createContext<FullscreenControls | null>(null);

interface LayoutControls extends FullscreenControls {
  collapsed: boolean;
  toggleDirectory: () => void;
}

export function useDisplay(root: RefObject<HTMLDivElement | null>): LayoutControls {
  const [{ mode, collapsed }, dispatch] = useReducer(changeDisplay, initialDisplay);
  const pending = useRef(false);

  useEffect((): (() => void) => {
    // 按 Esc、浏览器工具栏退出和页面按钮退出共用同一状态来源。
    const sync = (): void => dispatch(document.fullscreenElement === root.current ? "native" : "normal");
    document.addEventListener("fullscreenchange", sync);
    return (): void => document.removeEventListener("fullscreenchange", sync);
  }, [root]);

  useEffect((): (() => void) | undefined => {
    if (mode !== "page") return;
    const escape = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !event.defaultPrevented) dispatch("normal");
    };
    document.addEventListener("keydown", escape);
    return (): void => document.removeEventListener("keydown", escape);
  }, [mode]);

  async function toggleFullscreen(): Promise<void> {
    const container = root.current;
    if (!container || pending.current) return;
    if (mode === "page") { dispatch("normal"); return; }
    const exiting = document.fullscreenElement === container;
    pending.current = true;
    try {
      if (exiting) await document.exitFullscreen();
      else if (document.fullscreenEnabled && container.requestFullscreen) await container.requestFullscreen();
      else dispatch("page");
    } catch {
      // 浏览器或嵌入环境不允许原生全屏时仍能铺满页面。
      if (!exiting && container.isConnected) dispatch("page");
    } finally {
      pending.current = false;
    }
  }

  return { mode, collapsed, toggleFullscreen, toggleDirectory: (): void => dispatch("toggleDirectory") };
}
