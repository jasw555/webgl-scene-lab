import { useReducer, useState, type ChangeEvent } from "react";
import type { ExampleAction, ExampleSlider } from "./types";
import styles from "./CesiumCanvas.module.scss";

interface ControlViewer {
  error: string;
  run: (update: () => void) => void;
}

export interface ActionButtonsProps {
  viewer: ControlViewer;
  actions?: ExampleAction[];
}

export function ActionButtons({ viewer, actions }: ActionButtonsProps): React.JSX.Element {
  // 有的操作只改变图层或播放状态，提示文案不会变化。点击后重新读取整组，兼顾复位和互斥选项。
  const [, refresh] = useReducer((revision: number): number => revision + 1, 0);
  function run(action: ExampleAction): void {
    viewer.run(action.run);
    if (actions?.some((item: ExampleAction): boolean => !!item.pressed)) refresh();
  }

  return <div className={styles.actions}>
    {actions?.map((action: ExampleAction): React.JSX.Element => (
      <button key={action.label} type="button" aria-pressed={viewer.error ? undefined : action.pressed?.()}
        disabled={!!viewer.error} onClick={(): void => run(action)}>
        {action.label}
      </button>
    ))}
  </div>;
}

export interface SliderFieldProps extends Omit<ExampleSlider, "id"> {
  disabled: boolean;
}

export function SliderField({ label, min, max, step, value, unit, disabled, onChange }: SliderFieldProps): React.JSX.Element {
  return <label className={styles.field}>
    <span>{label}<output>{Number(value.toFixed(2))}{unit}</output></span>
    <input aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={disabled}
      onChange={(event: ChangeEvent<HTMLInputElement>): void => onChange(event.currentTarget.valueAsNumber)} />
  </label>;
}

export interface SliderFieldsProps {
  viewer: ControlViewer;
  sliders?: ExampleSlider[];
}

export function SliderFields({ viewer, sliders }: SliderFieldsProps): React.JSX.Element {
  const [values, setValues] = useState<Record<string, number>>({});
  return <>{sliders?.map((slider: ExampleSlider): React.JSX.Element => (
    <SliderField key={slider.id} {...slider} value={values[slider.id] ?? slider.value} disabled={!!viewer.error}
      onChange={(value: number): void => {
        setValues((previous): Record<string, number> => ({ ...previous, [slider.id]: value }));
        viewer.run((): void => slider.onChange(value));
      }} />
  ))}</>;
}

export interface CesiumReferenceProps {
  href?: string;
  label?: string;
}

export function CesiumReference({
  href = "https://support.kqgeo.com:18700/#/webgl/examples", label = "参考示例目录",
}: CesiumReferenceProps): React.JSX.Element {
  return <a className={styles.reference} href={href} target="_blank" rel="noreferrer">{label} ↗</a>;
}

export interface CesiumStatusProps {
  loading: boolean;
  error: string;
}

export function CesiumStatus({ loading, error }: CesiumStatusProps): React.JSX.Element {
  return <footer className={styles.footer}><i />CesiumJS <span>·</span> WGS84 <span>·</span> {error ? "加载异常" : loading ? "加载中" : "交互已就绪"}</footer>;
}
