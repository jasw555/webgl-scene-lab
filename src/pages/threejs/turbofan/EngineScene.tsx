import { useLayoutEffect, useRef, type RefObject } from "react";
import type { RegisterSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { createViewer, type EngineViewer } from "./viewer";
import type { Elements } from "./overlays";
import type { Action, State } from "./state";

export interface EngineSceneProps {
  register: RegisterSceneDisposal;
  state: State;
  reduced: boolean;
  dispatch: (action: Action) => void;
  elements: { [K in keyof Elements]: RefObject<Elements[K] | null> };
}

export function EngineScene({ state, reduced, dispatch, elements, register }: EngineSceneProps): null {
  const { gl, camera, invalidate } = useThree();
  const viewer = useRef<EngineViewer | null>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const popup = elements.popup.current, leader = elements.leader.current;
    const labels = elements.labels.current, probe = elements.probe.current;
    const dock = elements.dock.current, header = elements.header.current;
    if (!(camera instanceof PerspectiveCamera) || !popup || !leader || !labels || !probe || !dock || !header) return;
    const ui = { popup, leader, labels, probe, dock, header };
    const instance = createViewer(gl, camera, ui, dispatch, invalidate);
    viewer.current = instance;
    return register((): void => {
      viewer.current = null;
      instance.dispose();
    });
  }, [gl, camera, elements, dispatch, invalidate, register]);

  useLayoutEffect((): void => { invalidate(); }, [state, reduced, invalidate]);
  // 由场景负责后处理，避免 R3F 再次绘制。
  useFrame(({ size }, delta: number): void => {
    viewer.current?.draw(state, reduced, size.width, size.height, delta);
  }, 1);
  return null;
}
