import { useLayoutEffect, useRef, type RefObject } from "react";
import type { RegisterSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { useFrame, useThree } from "@react-three/fiber";
import { createViewer, type BuildingViewer } from "./viewer";
import type { Overlays } from "./overlays";
import type { Action, BuildingState } from "./state";

export interface BuildingSceneProps {
  register: RegisterSceneDisposal;
  state: BuildingState;
  reduced: boolean;
  dispatch: (action: Action) => void;
  elements: { [K in keyof Overlays]: RefObject<Overlays[K] | null> };
}

export function BuildingScene({ state, reduced, dispatch, elements, register }: BuildingSceneProps): null {
  const { gl, camera, invalidate } = useThree();
  const viewer = useRef<BuildingViewer | null>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const labels = elements.labels.current;
    const popup = elements.popup.current;
    const leader = elements.leader.current;
    if (!labels || !popup || !leader) return;
    const instance = createViewer(gl, camera, { labels, popup, leader }, dispatch, invalidate);
    viewer.current = instance;
    return register((): void => {
      viewer.current = null;
      instance.dispose();
    });
  }, [gl, camera, elements, dispatch, invalidate, register]);

  useLayoutEffect((): void => { invalidate(); }, [state, reduced, invalidate]);
  // 由场景高光合成完成最后一次绘制，避免 R3F 再次覆盖画面。
  useFrame(({ size }, delta: number): void => {
    viewer.current?.draw(state, reduced, size.width, size.height, delta);
  }, 1);
  return null;
}
