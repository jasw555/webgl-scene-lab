export type DisplayMode = "normal" | "native" | "page";

export interface DisplayState {
  mode: DisplayMode;
  collapsed: boolean;
  // 全屏内可以临时展开目录，退出后还原进入前的选择。
  normalCollapsed: boolean;
}

export const initialDisplay: DisplayState = { mode: "normal", collapsed: false, normalCollapsed: false };

export function changeDisplay(state: DisplayState, action: DisplayMode | "toggleDirectory"): DisplayState {
  if (action === "toggleDirectory") {
    const collapsed = !state.collapsed;
    return { ...state, collapsed, normalCollapsed: state.mode === "normal" ? collapsed : state.normalCollapsed };
  }
  if (action === state.mode) return state;
  return { ...state, mode: action, collapsed: action === "normal" ? state.normalCollapsed : true };
}
