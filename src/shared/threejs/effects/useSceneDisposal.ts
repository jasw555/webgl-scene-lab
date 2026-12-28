import { useCallback, useLayoutEffect, useRef } from "react";

type Release = () => void;
export type RegisterSceneDisposal = (dispose: Release) => Release;

/**
 * OrbitControls 按画布的根节点移除键盘监听。由页面在画布脱离文档前释放，
 * 同时允许 R3F 子树独立重挂载。每个实例的两个清理入口只执行一次。
 */
export function useSceneDisposal(): RegisterSceneDisposal {
  const current = useRef<Release | null>(null);
  useLayoutEffect((): Release => (): void => { current.current?.(); }, []);
  return useCallback((dispose: Release): Release => {
    const release = (): void => {
      if (current.current !== release) return;
      current.current = null;
      dispose();
    };
    current.current = release;
    return release;
  }, []);
}
