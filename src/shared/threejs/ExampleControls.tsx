import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/shared/components/Icon";
import styles from "./ExampleLayout.module.scss";
import { formatControlValue } from "./controlMath";

export interface NumberControlProps { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (value: number) => void }
/** 标签同时关联滑块与数值；保留原生 range 的键盘操作、范围与步进语义。 */
export function NumberControl({ label, value, min, max, step = 0.1, unit = "", onChange }: NumberControlProps): React.JSX.Element {
  return <label className={styles.field}><span>{label}<output>{formatControlValue(value, step)}{unit}</output></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={(event): void => onChange(event.currentTarget.valueAsNumber)} /></label>;
}

export interface ToggleControlProps { label: string; checked: boolean; onChange: (checked: boolean) => void }
export function ToggleControl({ label, checked, onChange }: ToggleControlProps): React.JSX.Element {
  return <label className={styles.toggle}><span>{label}</span><input type="checkbox" checked={checked} onChange={(event): void => onChange(event.currentTarget.checked)} /></label>;
}

export interface SelectControlProps { label: string; value: string; options: { label: string; value: string }[]; onChange: (value: string) => void }
export function SelectControl({ label, value, options, onChange }: SelectControlProps): React.JSX.Element {
  const id = useId();
  const selected = options.findIndex((item): boolean => item.value === value);
  const [cursor, setCursor] = useState<number | null>(null);
  const open = cursor !== null;
  const active = useRef<HTMLLIElement>(null);

  // 保持焦点在触发器上，窄屏滚动时让键盘当前项留在控制面板的可见范围内。
  useLayoutEffect((): void => {
    active.current?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  function select(index: number): void {
    setCursor(null);
    if (options[index]) onChange(options[index].value);
  }
  function key(event: KeyboardEvent<HTMLButtonElement>): void {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown": setCursor(Math.min(last, (cursor ?? selected) + 1)); break;
      case "ArrowUp": setCursor(Math.max(0, (cursor ?? selected) - 1)); break;
      case "Home": setCursor(0); break;
      case "End": setCursor(last); break;
      case "Enter":
      case " ":
        if (open) select(cursor);
        else setCursor(Math.max(0, selected));
        break;
      case "Escape": setCursor(null); break;
      case "Tab": setCursor(null); return;
      default: return;
    }
    event.preventDefault();
  }
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <div className={styles.select}>
      <button id={id} type="button" role="combobox" aria-expanded={open} aria-haspopup="listbox"
        aria-controls={open ? id + "-options" : undefined}
        aria-activedescendant={open ? id + "-" + cursor : undefined}
        onBlur={(): void => setCursor(null)} onKeyDown={key}
        onClick={(): void => setCursor(open ? null : Math.max(0, selected))}>
        <span>{options[selected]?.label}</span><Icon name="chevron" />
      </button>
      {open && <ul id={id + "-options"} role="listbox" aria-label={label}>
        {options.map((option, i: number): React.JSX.Element => <li key={option.value}
          id={id + "-" + i} ref={cursor === i ? active : null}
          role="option" aria-selected={selected === i} data-highlighted={cursor === i}
          onMouseDown={(event): void => event.preventDefault()} onClick={(): void => select(i)}>
          <span>{option.label}</span>{selected === i && <Icon name="check" />}
        </li>)}
      </ul>}
    </div>
  </div>;
}

export interface ActionButtonProps { children: ReactNode; onClick: () => void }
export function ActionButton({ children, onClick }: ActionButtonProps): React.JSX.Element { return <button type="button" className={styles.action} onClick={onClick}>{children}</button>; }
