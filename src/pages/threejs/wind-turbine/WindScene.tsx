import { useLayoutEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { createViewer, type Viewer } from "./viewer";
import type { PartId } from "./parts";
import type { Overlays } from "./overlays";
import type { ViewerState } from "./viewerState";

export interface WindSceneProps {
  state: ViewerState;
  reduced: boolean;
  select: (id: PartId | null) => void;
  elements: { [Key in keyof Overlays]: RefObject<Overlays[Key] | null> };
}

export function WindScene({ elements, state, reduced, select }: WindSceneProps): React.JSX.Element {
  const { gl, scene, camera, invalidate } = useThree();
  const viewer = useRef<Viewer | null>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const slider = elements.slider.current;
    const labels = elements.labels.current;
    const popup = elements.popup.current;
    const leader = elements.leader.current;
    if (!slider || !labels || !popup || !leader) return;
    viewer.current = createViewer(scene, camera, gl.domElement, { slider, labels, popup, leader }, select, (): void => invalidate());
    return (): void => {
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [gl, scene, camera, elements, select, invalidate]);

  useLayoutEffect((): void => { invalidate(); }, [state, reduced, invalidate]);

  useFrame(({ size }, delta: number): void => {
    viewer.current?.update(state, reduced, size.width, size.height, delta);
  });
  return <>
    <hemisphereLight args={[0xdceeff, 0x24314a, 2]} />
    <directionalLight color={0xf4f5ff} intensity={3.7} position={[-9, 12, 10]} />
    <directionalLight color={0x7fbed0} intensity={2.5} position={[4, 2, -9]} />
    <directionalLight color={0xaaa5d5} intensity={1.8} position={[9, 9, 3]} />
  </>;
}
