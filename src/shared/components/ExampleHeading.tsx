import { Icon } from "./Icon";
import styles from "./ExampleHeading.module.scss";

export interface ExampleHeadingProps {
  engine: "Three.js" | "Cesium";
  name: string;
  category: string;
  description: string;
  tags: readonly string[];
  classNames?: Partial<Record<"heading" | "tags", string>>;
}

export function ExampleHeading({
  engine, name, category, description, tags, classNames,
}: ExampleHeadingProps): React.JSX.Element {
  return (
    <header className={[styles.heading, classNames?.heading].filter(Boolean).join(" ")}>
      <small>
        <Icon name={engine === "Cesium" ? "globe" : "wire"} />
        {engine}<Icon name="chevron" />{category}
      </small>
      <h1>{name}</h1>
      <p>{description}</p>
      <div className={[styles.tags, classNames?.tags].filter(Boolean).join(" ")}>
        {tags.map((tag: string): React.JSX.Element => <span key={tag}>{tag}</span>)}
      </div>
    </header>
  );
}
