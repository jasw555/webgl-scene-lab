import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Viewer } from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { getCesiumExample, type CesiumExampleId } from "./examples";
import type { CesiumExample, ExampleSession, Reporter } from "./types";
import { createViewer } from "./viewer";
import styles from "./CesiumScene.module.scss";

export interface CesiumSceneProps {
  id: CesiumExampleId;
  setup: (viewer: Viewer, report: Reporter, search: string) => ExampleSession | Promise<ExampleSession>;
  search?: string;
  scene3DOnly?: boolean;
  showControls?: boolean;
  reference?: { href: string; label: string };
  children?: (values: Readonly<Record<string, number>>) => ReactNode;
}

export interface ViewerSessionProps extends Omit<CesiumSceneProps, "id"> {
  example: CesiumExample;
  onReset: () => void;
}

const defaultReference = { href: "https://support.kqgeo.com:18700/#/webgl/examples", label: "参考示例目录" };

// 页面直接传入本例的初始化函数，目录数据只用于标题和说明。
export function CesiumScene({ id, ...props }: CesiumSceneProps): React.JSX.Element {
  const [revision, setRevision] = useState(0);
  const example = getCesiumExample(id);
  if (!example) throw new Error(`未注册的 Cesium 示例：${id}`);
  const reset = (): void => setRevision((previous: number): number => previous + 1);
  return <ViewerSession key={revision} {...props} example={example} onReset={reset} />;
}

function ViewerSession({
  example, setup, onReset, search = "", scene3DOnly = false,
  showControls = true, reference = defaultReference, children,
}: ViewerSessionProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const [session, setSession] = useState<ExampleSession>({});
  const [values, setValues] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("拖动旋转 · 滚轮缩放 · 中键或 Ctrl + 拖动倾斜");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect((): (() => void) | undefined => {
    if (!containerRef.current) return undefined;
    let active = true;
    let viewer: Viewer | undefined;
    let currentSession: ExampleSession | undefined;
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
          setLoading(false);
          setError(cause instanceof Error ? cause.message : "WebGL 渲染失败，请检查浏览器硬件加速后重试。");
        }
      });
      const result = await setup(viewer, report, search);
      // 场景可能比页面更晚加载完。此时仍要回收刚创建的资源。
      if (!active || instance.isDestroyed()) { result.dispose?.(); return; }
      currentSession = result;
      setSession(result);
      setValues(Object.fromEntries((result.sliders ?? []).map((slider): [string, number] => [slider.id, slider.value])));
      setLoading(false);
      instance.scene.requestRender();
    }).catch((cause: unknown): void => {
      if (active) {
        setError(cause instanceof Error ? cause.message : "无法初始化 Cesium，请确认浏览器支持 WebGL2。");
        setLoading(false);
        releaseViewer();
      }
    });
    return (): void => {
      active = false;
      releaseViewer();
    };
  }, [setup, scene3DOnly, search]);

  const runControl = (update: () => void): void => {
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
  return (
    <section className={styles.container} aria-label={`Cesium ${example.name}示例`}>
      <div ref={containerRef} className={styles.viewer} aria-label="Cesium 三维地球画布" />
      {showControls && <ExampleOverlay engine="Cesium" name={example.name} category={example.category}
        description={example.description} tags={example.tags} onReset={onReset} status={message}
        reference={<a className={styles.reference} href={reference.href} target="_blank" rel="noreferrer">{reference.label} ↗</a>}>
        <div className={styles.actions}>{session.actions?.map((action) => <button key={action.label} type="button" disabled={loading || !!error} onClick={(): void => runControl(action.run)}>{action.label}</button>)}</div>
        {session.sliders?.map((slider) => <label className={styles.field} key={slider.id}>
          <span>{slider.label}<output>{Number((values[slider.id] ?? slider.value).toFixed(2))}{slider.unit ?? ""}</output></span>
          <input aria-label={slider.label} type="range" min={slider.min} max={slider.max} step={slider.step} value={values[slider.id] ?? slider.value} disabled={loading || !!error} onChange={(event): void => {
            const value = event.currentTarget.valueAsNumber;
            setValues((previous): Record<string, number> => ({ ...previous, [slider.id]: value }));
            runControl((): void => slider.onChange(value));
          }} />
        </label>)}
      </ExampleOverlay>}
      {!loading && !error && session.overlay}
      {children?.(values)}
      {loading && !error && <div className={styles.loading} role="status">正在初始化地球与示例…</div>}
      {error && <div className={styles.error} role="alert"><h2>示例暂时无法加载</h2><p>{error}</p><button type="button" onClick={onReset}>重新加载</button></div>}
      {showControls && <footer className={styles.footer}><i />CesiumJS <span>·</span> WGS84 <span>·</span> {error ? "加载异常" : loading ? "加载中" : "交互已就绪"}</footer>}
    </section>
  );
}
