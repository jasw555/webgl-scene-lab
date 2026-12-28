import type { ReactNode } from "react";
import { getThreeExample } from "./examples";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import styles from "./ExampleLayout.module.scss";

export interface ExampleLayoutProps {
  id: string;
  controls: ReactNode;
  children: ReactNode;
  status?: string;
  onReset: () => void;
}

export function ExampleLayout({ id, controls, children, status, onReset }: ExampleLayoutProps): React.JSX.Element {
  // 展示名称与介绍始终读取同一目录元数据，防止左侧导航和页面标题各维护一份。
  // 场景、说明层、控制面板分别由 CSS 管理 pointer-events，面板外拖拽仍到达画布。
  const example = getThreeExample(id);
  return <section className={styles.container} data-example={id} aria-label={`Three.js ${example?.name ?? id}示例`}>
    <div className={styles.scene}>{children}</div>
    {example && <ExampleOverlay engine="Three.js" name={example.name} category={example.category}
      description={example.description} tags={example.tags} onReset={onReset}
      status={status ?? "拖动旋转 · 滚轮缩放 · 右键平移"}>
      <div className={styles.controls}>{controls}</div>
    </ExampleOverlay>}
    <footer className={styles.footer}><i /> Three.js <span>·</span> 实时交互 <span>·</span> {example?.name}</footer>
  </section>;
}
