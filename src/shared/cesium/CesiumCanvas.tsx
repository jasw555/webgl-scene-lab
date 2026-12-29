import type { ReactNode, RefObject } from "react";
import "cesium/Build/Cesium/Widgets/widgets.css";
import styles from "./CesiumCanvas.module.scss";

export interface CesiumCanvasProps {
  name: string;
  viewer: {
    containerRef: RefObject<HTMLDivElement | null>;
    loading: boolean;
    error: string;
  };
  onReset: () => void;
  children: ReactNode;
}

export function CesiumCanvas({ name, viewer, onReset, children }: CesiumCanvasProps): React.JSX.Element {
  const { containerRef, loading, error } = viewer;
  return (
    <section className={styles.container} aria-label={`Cesium ${name}示例`}>
      <div ref={containerRef} className={styles.viewer} aria-label="Cesium 三维地球画布" />
      {children}
      {loading && <div className={styles.loading} role="status">正在初始化地球与示例…</div>}
      {error && <div className={styles.error} role="alert"><h2>示例暂时无法加载</h2><p>{error}</p><button type="button" onClick={onReset}>重新加载</button></div>}
    </section>
  );
}
