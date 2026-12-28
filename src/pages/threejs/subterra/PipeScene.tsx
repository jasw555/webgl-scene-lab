import { useLayoutEffect, useRef, type RefObject } from "react";
import type { RegisterSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { createViewer, type PipeViewer } from "./viewer";
import type { Elements } from "./overlays";
import type { Action, State } from "./state";

export interface PipeSceneProps {
  register: RegisterSceneDisposal;
  state: State;
  reduced: boolean;
  dispatch: (action: Action) => void;
  elements: { [K in keyof Elements]: RefObject<Elements[K] | null> };
}

export function PipeScene({ state, reduced, dispatch, elements, register }: PipeSceneProps): null {
  const { gl, camera, invalidate } = useThree();
  const viewer = useRef<PipeViewer | null>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const popup = elements.popup.current, leader = elements.leader.current;
    const reading = elements.reading.current, markers = elements.markers.current;
    if (!(camera instanceof PerspectiveCamera) || !popup || !leader || !reading || !markers) return;
    const ui = { popup, leader, reading, markers };
    const instance = createViewer(gl, camera, ui, dispatch, invalidate);
    viewer.current = instance;
    return register((): void => {
      viewer.current = null;
      instance.dispose();
    });
  }, [gl, camera, elements, dispatch, invalidate, register]);

  useLayoutEffect((): void => { invalidate(); }, [state, reduced, invalidate]);
  // 管廊、光晕与镜头过渡共用当前画布，完成合成后无需默认的额外绘制。
  useFrame(({ size }, delta: number): void => {
    viewer.current?.draw(state, reduced, size.width, size.height, delta);
  }, 1);
  return null;
}
