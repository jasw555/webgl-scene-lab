import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { PerspectiveCamera } from "three";
import { ExampleOverlay } from "@/shared/components/ExampleOverlay";
import { ActionButton, NumberControl } from "@/shared/threejs/ExampleControls";
import layout from "@/shared/threejs/ExampleLayout.module.scss";
import { ResettableScene } from "@/shared/threejs/ResettableScene";
import { SceneCanvas } from "@/shared/threejs/SceneCanvas";
import type { ExamplePageProps } from "@/shared/threejs/types";
import { Lanyard } from "./Lanyard";
import { example } from "./meta";

function fitCamera(camera: PerspectiveCamera, width: number, height: number, canvas: HTMLCanvasElement): void {
  const bottom = width < 480 || (width < 610 && height >= 480);
  const side = !bottom && width < 850;
  const root = canvas.closest("section");
  const top = canvas.getBoundingClientRect().top;
  const start = bottom ? (root?.querySelector("header")?.getBoundingClientRect().bottom ?? top) - top + 5
    : side ? Math.min(170, height * .32) : 0;
  const end = bottom ? (root?.querySelector("aside")?.getBoundingClientRect().top ?? (top + height)) - top - 5 : height;
  const offset = side && width < 700 ? Math.min(122, width * .22) : 0;
  camera.zoom = Math.min(Math.max(90, end - start), (width - 2 * offset) * 1.55) / height;
  camera.setViewOffset(width, height, offset, (height - start - end) / 2, width, height);
}

function Studio(): React.JSX.Element {
  const { camera, gl, size: { width, height } } = useThree();
  useLayoutEffect((): (() => void) | undefined => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const fit = (): void => fitCamera(camera, width, height, gl.domElement);
    fit();
    const observer = new ResizeObserver(fit);
    gl.domElement.closest("section")?.querySelectorAll("header, aside").forEach((el): void => observer.observe(el));
    return (): void => observer.disconnect();
  }, [camera, gl, width, height]);
  return <>
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial depthWrite={false} vertexShader="varying vec2 pos; void main(){pos=position.xy; gl_Position=vec4(pos,.999,1.);}"
        fragmentShader={`
          varying vec2 pos;
          void main() {
            vec3 color = vec3(.008, .014, .036);
            color += vec3(.064, .13, .215) * exp(-2.2 * dot(pos, pos));
            color += vec3(.04, .085, .11) * exp(-4. * distance(pos, vec2(-.35, .52)));
            gl_FragColor = vec4(color, 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `} />
    </mesh>
    <hemisphereLight args={["#e6f7ff", "#90adff", 1.45]} />
    <directionalLight position={[-3, 2, 5]} intensity={2.6} />
    <directionalLight position={[4, 1, 2]} color="#ffe7cc" intensity={1.12} />
  </>;
}

function StrapExample({ onReset }: ExamplePageProps): React.JSX.Element {
  const [gravity, setGravity] = useState(22);
  const [back, setBack] = useState(false);
  const [push, setPush] = useState(0);
  const flip = useCallback((): void => setBack((old: boolean): boolean => !old), []);
  const media = useMemo((): MediaQueryList => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(media.matches);
  useEffect((): (() => void) => {
    const update = (): void => setReduced(media.matches);
    media.addEventListener("change", update);
    return (): void => media.removeEventListener("change", update);
  }, [media]);
  return <section className={layout.container} data-example={example.id} aria-label={example.name}>
    <SceneCanvas camera={[0, 0, 8.7]} lighting={false} orbit={false}>
      <Studio />
      <Suspense fallback={null}>
        <Physics colliders={false} gravity={[0, -gravity, 0]} timeStep={1 / 90} updatePriority={-1}
          numSolverIterations={9} interpolate={false}>
          <Lanyard back={back} flip={flip} push={push} reduced={reduced} />
        </Physics>
      </Suspense>
    </SceneCanvas>
    <ExampleOverlay engine="Three.js" {...example} onReset={onReset}>
      <div className={layout.controls}>
        <NumberControl label="重力强度" min={6} max={40} step={1} value={gravity} onChange={setGravity} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <ActionButton onClick={(): void => setPush((value: number): number => value + 1)}>拨动工牌</ActionButton>
          <ActionButton onClick={flip}>{back ? "翻到正面" : "翻到背面"}</ActionButton>
        </div>
      </div>
    </ExampleOverlay>
    <footer className={layout.footer}><i /> Three.js <span>·</span> Rapier <span>·</span> {example.name}</footer>
  </section>;
}

export default function LanyardPage(): React.JSX.Element {
  return <ResettableScene scene={StrapExample} />;
}
