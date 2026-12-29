import { useEffect, useRef, useState, type RefObject } from "react";
import type { Viewer } from "cesium";
import type { ExampleSession, Reporter } from "./types";
import { createViewer } from "./viewer";

interface ViewerOptions {
  search?: string;
  scene3DOnly?: boolean;
}

interface ViewerState<Session> {
  containerRef: RefObject<HTMLDivElement | null>;
  session?: Session;
  message: string;
  error: string;
  loading: boolean;
  revision: number;
  reset: () => void;
  run: (update: () => void) => void;
}

const initialMessage = "拖动旋转 · 滚轮缩放 · 中键或 Ctrl + 拖动倾斜";

/** 管理单个 Viewer 的生命周期。页面选择初始化过程，负责组织控件与专用视图。 */
export function useCesiumViewer<Session extends ExampleSession>(
  setup: (viewer: Viewer, report: Reporter, search: string) => Session | Promise<Session>,
  { search = "", scene3DOnly = false }: ViewerOptions = {},
): ViewerState<Session> {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const [revision, setRevision] = useState(0);
  const [session, setSession] = useState<Session>();
  const [message, setMessage] = useState(initialMessage);
  const [error, setError] = useState("");

  const reset = (): void => {
    setRevision((previous: number): number => previous + 1);
    setSession(undefined);
    setMessage(initialMessage);
    setError("");
  };

  useEffect((): (() => void) | undefined => {
    if (!containerRef.current) return undefined;
    let active = true;
    let viewer: Viewer | undefined;
    let currentSession: Session | undefined;
    let removeRenderError: (() => void) | undefined;
    const report = (text: string): void => { if (active) setMessage(text); };
    const container = containerRef.current;
    const releaseViewer = (): void => {
      removeRenderError?.();
      removeRenderError = undefined;
      viewerRef.current = null;
      // 先清理依赖 Viewer 的场景资源，最后销毁 Viewer。
      const previousSession = currentSession;
      currentSession = undefined;
      try {
        previousSession?.dispose?.();
      } finally {
        if (viewer && !viewer.isDestroyed()) viewer.destroy();
      }
    };
    // 延后一个微任务，让 StrictMode 的首次清理有机会取消 Viewer 初始化。
    void Promise.resolve().then(async (): Promise<void> => {
      if (!active) return;
      viewer = createViewer(container, report, scene3DOnly);
      viewerRef.current = viewer;
      const instance = viewer;
      removeRenderError = viewer.scene.renderError.addEventListener((_scene: unknown, cause: unknown): void => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "WebGL 渲染失败，请检查浏览器硬件加速后重试。");
        }
      });
      const result = await setup(viewer, report, search);
      // 场景可能比页面更晚加载完。此时仍要回收刚创建的资源。
      if (!active || instance.isDestroyed()) { result.dispose?.(); return; }
      currentSession = result;
      setSession(result);
      instance.scene.requestRender();
    }).catch((cause: unknown): void => {
      if (active) {
        setError(cause instanceof Error ? cause.message : "无法初始化 Cesium，请确认浏览器支持 WebGL2。");
        releaseViewer();
      }
    });
    return (): void => {
      active = false;
      releaseViewer();
    };
  }, [setup, scene3DOnly, search, revision]);

  const run = (update: () => void): void => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    try {
      update();
      // Viewer 按需渲染，控件改变场景后需显式请求一帧。
      viewer.scene.requestRender();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "操作未完成，请重置示例后重试。");
    }
  };
  return { containerRef, session, message, error, loading: !session && !error, revision, reset, run };
}
