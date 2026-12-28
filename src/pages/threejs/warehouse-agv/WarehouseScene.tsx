import { useLayoutEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createViewer, type Viewer } from "./viewer";
import { disposeWarehouse } from "./warehouse";
import type { Handlers, ViewerState } from "./state";
import type { OverlayRefs } from "./overlays";

export interface WarehouseSceneProps {
  state: ViewerState;
  reduced: boolean;
  handlers: Handlers;
  refs: { [K in keyof OverlayRefs]: RefObject<OverlayRefs[K] | null> };
}

export function WarehouseScene({ state, reduced, handlers, refs }: WarehouseSceneProps): React.JSX.Element {
  const { scene, camera, gl, invalidate } = useThree();
  const viewer = useRef<Viewer | null>(null);
  useLayoutEffect((): (() => void) => {
    const controller = new AbortController();
    async function load(): Promise<void> {
      const response = await fetch(import.meta.env.BASE_URL + "models/warehouse.glb", { signal: controller.signal });
      if (!response.ok) throw new Error("仓储模型加载失败");
      const data = await response.arrayBuffer();
      if (controller.signal.aborted) return;
      const loaded = await new GLTFLoader().parseAsync(data, "");
      const card = refs.card.current;
      const labels = refs.labels.current;
      const line = refs.line.current;
      if (!card || !labels || !line || controller.signal.aborted) {
        disposeWarehouse(loaded.scene);
        return;
      }
      viewer.current = createViewer(loaded.scene, scene, camera, gl.domElement, { card, labels, line }, handlers, (): void => invalidate());
      handlers.ready();
      invalidate();
    }
    void load().catch((error: unknown): void => {
      if (!controller.signal.aborted) {
        console.error(error);
        handlers.fail();
      }
    });
    return (): void => {
      controller.abort();
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [refs, scene, handlers, camera, gl, invalidate]);

  useLayoutEffect((): void => { invalidate(); }, [state, invalidate, reduced]);
  useFrame(({ size }, delta: number): void => {
    viewer.current?.draw(state, reduced, size.width, size.height, delta);
  });
  const { day } = state;
  return <>
    <hemisphereLight color={day ? 0xfffaff : 0xb8e0ff} groundColor={day ? 0xc5dded : 0x335280} intensity={day ? 1.75 : 1.38} />
    <directionalLight position={[9, 20, 12]} color={day ? 0xfff7ed : 0xc5e5ff} intensity={day ? 2.45 : 1.95}
      castShadow shadow-mapSize={[1536, 1536]} shadow-bias={-0.00025} shadow-normalBias={0.025}
      shadow-camera-left={-21} shadow-camera-right={21} shadow-camera-top={18} shadow-camera-bottom={-18} />
    <directionalLight position={[-8, 10, -10]} color={day ? 0xd4efff : 0x57dfff} intensity={1.1} />
    <pointLight position={[1, 6.3, 1]} color={day ? 0xfff9ec : 0x25eee6} intensity={day ? 22 : 119} distance={25} />
  </>;
}
