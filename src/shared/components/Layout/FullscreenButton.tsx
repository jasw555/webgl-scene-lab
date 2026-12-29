import { useContext } from "react";
import { Icon } from "../Icon";
import { FullscreenContext } from "./useDisplay";

export interface FullscreenButtonProps {
  className?: string;
  showLabel?: boolean;
}

export function FullscreenButton({ className, showLabel }: FullscreenButtonProps): React.JSX.Element | null {
  const controls = useContext(FullscreenContext);
  if (!controls) return null;
  const active = controls.mode !== "normal";
  const label = active ? "退出全屏" : "进入全屏";
  return (
    <button type="button" className={className} aria-label={label} aria-pressed={active}
      title={controls.mode === "page" ? "退出网页全屏" : label} onClick={controls.toggleFullscreen}>
      <Icon name={active ? "exitFullscreen" : "fullscreen"} />
      {showLabel && <span>{active ? "退出全屏" : "全屏浏览"}</span>}
    </button>
  );
}
