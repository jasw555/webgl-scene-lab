import { useState, type ComponentType } from "react";
import type { ExamplePageProps } from "./types";

export interface ResettableSceneProps {
  scene: ComponentType<ExamplePageProps>;
}

// 只有需要完整重建的示例使用此组件。重置时卸载场景，保留导航和当前地址。
export function ResettableScene({ scene: Scene }: ResettableSceneProps): React.JSX.Element {
  const [revision, setRevision] = useState(0);
  const reset = (): void => setRevision((previous: number): number => previous + 1);
  return <Scene key={revision} onReset={reset} />;
}
