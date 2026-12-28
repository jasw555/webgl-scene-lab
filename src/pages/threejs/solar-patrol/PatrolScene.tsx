import { useLayoutEffect, useRef, type RefObject } from "react";
import type { RegisterSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { createViewer, type PatrolViewer } from "./viewer";
import type { Elements } from "./overlays";
import type { Action, PatrolState } from "./state";

export interface PatrolSceneProps {
  register: RegisterSceneDisposal;
  state: PatrolState;
  reduced: boolean;
  dispatch: (action: Action) => void;
  elements: { [K in keyof Elements]: RefObject<Elements[K] | null> };
}

export function PatrolScene({ state, reduced, dispatch, elements, register }: PatrolSceneProps): null {
  const { gl, camera, invalidate } = useThree();
  const viewer = useRef<PatrolViewer | null>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const popup = elements.popup.current, leader = elements.leader.current, image = elements.image.current;
    const progress = elements.progress.current, clock = elements.clock.current;
    const markers = elements.markers.current, reading = elements.reading.current;
    if (!(camera instanceof PerspectiveCamera) || !popup || !leader || !image || !progress || !clock || !markers || !reading) return;
    const ui = { popup, leader, image, progress, clock, markers, reading };
    const instance = createViewer(gl, camera, ui, dispatch, invalidate);
    viewer.current = instance;
    return register((): void => {
      viewer.current = null;
      instance.dispose();
    });
  }, [gl, camera, elements, dispatch, invalidate, register]);

  useLayoutEffect((): void => { invalidate(); }, [state, reduced, invalidate]);
  // 反射、场站和景深共用当前画布，完成合成后无需默认的额外绘制。
  useFrame(({ size }, delta: number): void => {
    viewer.current?.draw(state, reduced, size.width, size.height, delta);
  }, 1);
  return null;
}
