import { useId, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "./ExampleOverlay.module.scss";

type OverlayPart = "overlay" | "heading" | "tags" | "panel" | "status";

export interface ExampleOverlayProps {
  classNames?: Partial<Record<OverlayPart, string>>;
  engine: string;
  name: string;
  category: string;
  description: string;
  tags: readonly string[];
  children: ReactNode;
  status?: string;
  reference?: ReactNode;
  onReset: () => void;
}

// 只承载标题、面板和折叠状态。按钮行为、数值和画布生命周期仍由示例管理。
export function ExampleOverlay({
  engine, name, category, description, tags, children, status, reference, onReset, classNames,
}: ExampleOverlayProps): React.JSX.Element {
  const bodyId = useId();
  const [expanded, setExpanded] = useState(true);
  const part = (name: OverlayPart): string => [styles[name], classNames?.[name]].filter(Boolean).join(" ");
  return <div className={part("overlay")}>
    <header className={part("heading")}>
      <h1>{name}</h1>
      <small>{engine}<i aria-hidden="true" />{category}</small>
      <p>{description}</p>
      <div className={part("tags")}>{tags.map((tag: string): React.JSX.Element => <span key={tag}>{tag}</span>)}</div>
    </header>
    <aside className={part("panel")} aria-label="示例控制面板">
      <div className={styles.bar}>
        <h2>
          <button type="button" aria-expanded={expanded} aria-controls={bodyId}
            title={expanded ? "收起交互控制" : "展开交互控制"} onClick={(): void => setExpanded(!expanded)}>
            <Icon name="adjust" />交互控制<Icon name="chevron" />
          </button>
        </h2>
        <button type="button" className={styles.reset} title="重置示例" aria-label="重置示例" onClick={onReset}>
          <Icon name="reset" />重置
        </button>
      </div>
      <div className={styles.body} id={bodyId} hidden={!expanded}>
        {children}
        {status && <p className={part("status")} role="status">{status}</p>}
        {reference}
      </div>
    </aside>
  </div>;
}
