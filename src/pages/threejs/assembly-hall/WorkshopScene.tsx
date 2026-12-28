import { useLayoutEffect, useRef, type RefObject } from "react";
import type { RegisterSceneDisposal } from "@/shared/threejs/effects/useSceneDisposal";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { createViewer, type WorkshopViewer } from "./viewer";
import type { Elements } from "./overlays";
import type { Action, State } from "./state";

export interface WorkshopSceneProps {
  register: RegisterSceneDisposal;
  state: State;
  reduced: boolean;
  dispatch: (action: Action) => void;
  elements: { [K in keyof Elements]: RefObject<Elements[K] | null> };
}

export function WorkshopScene({ state, reduced, dispatch, elements, register }: WorkshopSceneProps): null {
  const { gl, camera, invalidate } = useThree();
  const viewer = useRef<WorkshopViewer | null>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const popup = elements.popup.current, leader = elements.leader.current;
    const reading = elements.reading.current, pin = elements.pin.current, slider = elements.slider.current;
    const phase = elements.phase.current, clock = elements.clock.current, station = elements.station.current;
    if (!(camera instanceof PerspectiveCamera) || !popup || !leader || !reading || !pin || !slider || !clock || !phase || !station) return;
    const ui = { popup, leader, reading, pin, slider, phase, clock, station };
    const instance = createViewer(gl, camera, ui, dispatch, invalidate);
    viewer.current = instance;
    return register((): void => {
      viewer.current = null;
      instance.dispose();
    });
  }, [gl, camera, elements, dispatch, invalidate, register]);

  useLayoutEffect((): void => { invalidate(); }, [state, reduced, invalidate]);
  // 生产和镜头共用当前帧的节拍，投影完成后只渲染一次。
  useFrame(({ size }, delta: number): void => {
    viewer.current?.draw(state, reduced, size.width, size.height, delta);
  }, 1);
  return null;
}
