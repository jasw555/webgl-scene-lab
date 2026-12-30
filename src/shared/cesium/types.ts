export interface ExampleAction {
  label: string;
  /** 只读已有模式或开关状态，随场景状态通知刷新。一次性操作省略此项。 */
  pressed?: () => boolean;
  run: () => void;
}

/** value 和 onChange 的值使用同一展示单位。 */
export interface ExampleSlider {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  onChange: (value: number) => void;
}

/** 场景退出时由 dispose 解除监听、回收 Blob URL 和自建材质。异步初始化可能迟到，清理需兼容重复调用和已销毁的 Viewer。 */
export interface ExampleSession {
  actions?: ExampleAction[];
  sliders?: ExampleSlider[];
  dispose?: () => void;
}

export interface CesiumExample {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
}

export type Reporter = (message: string) => void;
